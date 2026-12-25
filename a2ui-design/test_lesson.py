import json
import unittest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from server import app

class Exercises(unittest.TestCase):
    client=TestClient(app)
    def test_actions(self):
        for sample in ['ja','en']:
            reply=self.client.post('/api/lesson',json={'sample':sample}).json()
            for action in ['a','b']:
                result=self.client.post('/api/lesson',json={'lesson':reply['lesson'],'action':{'name':action}})
                items=result.json()['messages'][0]['createSurface']['components']
                self.assertEqual(action=='b','✓' in items[2]['text'])

    def test_model(self):
        secret='sk-'+'x'*20
        async def model(client,url,headers,json):
            self.assertEqual(url,'https://api.deepseek.com/chat/completions')
            self.assertEqual(headers['Authorization'],'Bearer '+secret)
            return httpx.Response(200,request=httpx.Request('POST',url),json={'choices':[{'message':{'content':content}}]})
        content=json.dumps(dict(topic='Test',question='I （　） a cat.',wrong='has',correct='have',explanation='I + have'))
        with patch.object(httpx.AsyncClient,'post',model):
            reply=self.client.post('/api/lesson',json={'topic':'grammar'},headers={'X-DeepSeek-Key':secret})
        self.assertEqual(reply.status_code,200)
        self.assertNotIn(secret,reply.text)
        self.assertEqual(self.client.post('/api/lesson',json={'topic':'grammar'}).status_code,401)
