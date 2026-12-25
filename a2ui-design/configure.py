"""Apply the teaching overlay to a clean, pinned Travel A2UI checkout."""
from pathlib import Path
import shutil
import sys

base=Path(__file__).parent
sample=Path(sys.argv[1])
for client, entry, extra, before, after in [
    ("flutter/lib", "main.dart", "Lesson.dart", "void main() => runApp(const TravelApp());",
     """import 'lesson.dart';
void main() => runApp(Uri.base.queryParameters.containsKey('travel')
    ? const TravelApp()
    : MaterialApp(debugShowCheckedModeBanner:false,theme:ThemeData(fontFamily:'StudySC',fontFamilyFallback:const ['StudyJP'],colorSchemeSeed:const Color(0xff285575)),home:const Lesson()));"""),
    ("web/src", "main.tsx", "Lesson.tsx", "specimen ? <Specimen",
     "location.pathname === '/mistakehub' ? <Lesson /> : specimen ? <Specimen")
]:
    target=sample/'apps'/client
    main=target/entry
    code=main.read_text()
    if after in code:
        pass
    elif before in code:
        code=code.replace(before,after)
        if entry.endswith('tsx'):
            code="import Lesson from './lesson.js';\n"+code
        main.write_text(code)
    elif after not in code:
        raise RuntimeError("Unsupported upstream version")
    if (base/extra).exists():
        shutil.copyfile(base/extra,target/extra.lower())

# Bundle CJK glyphs for Flutter web even when Google Fonts is inaccessible.
import hashlib
import urllib.request
flutter=sample/'apps/flutter'
files={
 'LICENSE.txt':'9ff5bb567e1b92c801fc1069e5fbf992ff8efccacb9db94e5959a5b3ba9bb903',
 'OTF/SimplifiedChinese/SourceHanSerifSC-Regular.otf':'78aa7a328fd974df2d688c8a9fd74a33d8334dfa84ab24d9d11efb2ffc464117',
 'OTF/Japanese/SourceHanSerif-Regular.otf':'066dfd35dbcb96f953ebd72eb182169c3cec6b7c0f18be22f1b6e3936ac6ac20'
}
for name,digest in files.items():
    dest=flutter/Path(name).name
    if not dest.exists():
        urllib.request.urlretrieve('https://raw.githubusercontent.com/adobe-fonts/source-han-serif/release/'+name,dest)
    if hashlib.sha256(dest.read_bytes()).hexdigest()!=digest:
        raise RuntimeError('Review Adobe font release: '+name)
spec=flutter/'pubspec.yaml'
if 'StudySC' not in spec.read_text():
    with spec.open('a') as out:
        out.write('''
  assets:
    - LICENSE.txt
  fonts:
    - family: StudySC
      fonts:
        - asset: SourceHanSerifSC-Regular.otf
    - family: StudyJP
      fonts:
        - asset: SourceHanSerif-Regular.otf
''')

# Avoid blocking the first paint on Google Fonts.
index=sample/'apps/web/index.html'
index.write_text(index.read_text().replace('rel="stylesheet"\n      href="https://fonts.',
    'rel="stylesheet" media="print" onload="this.media=\'all\'"\n      href="https://fonts.'))
