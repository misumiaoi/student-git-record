import 'dart:convert';
import 'package:web/web.dart' as web;
import 'package:a2ui_core/a2ui_core.dart';
import 'package:a2ui_flutter/a2ui_flutter.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:travel_a2ui_renderer/catalog.dart';
import 'package:travel_a2ui_renderer/surface.dart';

class Lesson extends StatefulWidget {
  const Lesson({super.key});
  @override
  State<Lesson> createState() => _LessonState();
}

class _LessonState extends State<Lesson> {
  final secret = TextEditingController();
  final topic = TextEditingController(text:'日语 N5 助词');
  MessageProcessor<ComponentImplementation>? processor;
  List? lesson;
  bool busy = false;
  String error = '';
  String wire = '';
  @override
  void initState() {super.initState(); send({'sample':'ja'});}
  @override
  void dispose(){
    processor?.dispose();
    secret.dispose();
    topic.dispose();
    super.dispose();
  }
  Future<void> send(Map<String,dynamic> body) async {
    if(busy) return;
    setState(() {busy=true;error='';});
    try {
      final headers={'Content-Type':'application/json'};
      if(body.containsKey('topic')){
        if(secret.text.trim().isEmpty || topic.text.trim().isEmpty) throw '请填写密钥和知识点';
        headers['X-DeepSeek-Key']=secret.text.trim();
        secret.clear();
      }
      final result=await http.post(Uri.base.resolve('/api/lesson'),headers:headers,body:utf8.encode(jsonEncode(body)));
      if(result.statusCode!=200) throw '请求失败（${result.statusCode}），请检查密钥、余额或重试';
      final data=jsonDecode(utf8.decode(result.bodyBytes));
      final catalog=await http.get(Uri.base.resolve('/api/catalog'));
      if(!mounted)return;
      final p=MessageProcessor<ComponentImplementation>(
        catalogs:[travelCatalog(jsonDecode(utf8.decode(catalog.bodyBytes)))],
        defaultVersion:A2uiProtocolVersion.v1_0,
        onAction:(action)=>send({...ActionMessage(version:'1.0',action:action).toJson(),'lesson':lesson}),
        onError:(_){},
      );
      final messages=List<Map<String,dynamic>>.from(data['messages']);
      p.processMessagesWithErrors(messages);
      if(p.model.getSurface('lesson')==null) {p.dispose();throw '渲染失败';}
      final old=processor;
      processor=p;
      lesson=data['lesson'];
      wire=const JsonEncoder.withIndent('  ').convert(messages);
      WidgetsBinding.instance.addPostFrameCallback((_){old?.dispose();});
    }catch(e){error=e is String?e:'连接失败，请重试';}
    finally{if(mounted)setState((){busy=false;});}
  }
  @override
  Widget build(BuildContext context){
    final surface=processor?.model.getSurface('lesson');
    return Scaffold(backgroundColor:const Color(0xfff5f3ea),body:SafeArea(child:Center(child:ConstrainedBox(
      constraints:const BoxConstraints(maxWidth:520),
      child:ListView(padding:const EdgeInsets.all(20),children:[
        Row(children:[
          const Expanded(child:Text('MistakeHub',style:TextStyle(fontSize:22,fontWeight:FontWeight.bold))),
          OutlinedButton(onPressed:()=>web.window.open('https://kitaku.org/mistakehub/login','_blank','noopener,noreferrer'),child:const Text('登录 ↗'))
        ]),
        const SizedBox(height:18),
        Wrap(spacing:12,children:[for(final entry in {'ja':'日语样题','en':'英语样题'}.entries)
          OutlinedButton(onPressed:busy?null:()=>send({'sample':entry.key}),child:Text(entry.value))]),
        if(busy)const LinearProgressIndicator(),
        if(error.isNotEmpty)Text(error,style:const TextStyle(color:Colors.red)),
        if(surface!=null)Card(child:Padding(padding:const EdgeInsets.all(20),child:Theme(data:Theme.of(context).copyWith(textTheme:Theme.of(context).textTheme.apply(fontFamily:RegExp(r'[ぁ-ヿ]').hasMatch(lesson![1])?'StudyJP':'StudySC')),child:TravelSurface(key:ObjectKey(processor),surface:surface)))),
        ExpansionTile(title:const Text('DeepSeek Flash · 自定义出题'),children:[
          const Text('只填写知识点。密钥随本次请求经服务器转发，不保存。调用按量计费。'),
          TextField(controller:topic,maxLength:160,decoration:const InputDecoration(labelText:'知识点')),
          TextField(controller:secret,obscureText:true,enableSuggestions:false,autocorrect:false,decoration:const InputDecoration(labelText:'DeepSeek API key')),
          FilledButton(onPressed:busy?null:()=>send({'topic':topic.text}),child:const Text('用 DeepSeek 出题'))
        ]),
        ExpansionTile(title:const Text('Wire · A2UI 1.0'),children:[SelectableText(wire,style:const TextStyle(fontFamily:"monospace"))])
      ])))));
  }
}
