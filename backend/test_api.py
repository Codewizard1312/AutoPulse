import unittest
from fastapi.testclient import TestClient
from main import app
client=TestClient(app)
class ApiTests(unittest.TestCase):
    def test_health(self): self.assertEqual(client.get('/health').json()['status'],'ok')
    def test_cost(self): self.assertEqual(client.post('/v1/estimate',json={'parts':1000,'labor':500,'tax':18}).json()['total'],1770)
    def test_invalid(self): self.assertEqual(client.post('/v1/estimate',json={'parts':-1,'labor':0,'tax':0}).status_code,422)
    def test_maintenance(self): self.assertEqual(client.post('/v1/maintenance',json={'odometer':20000,'last_service_odometer':9000,'interval_km':10000}).json()['status'],'overdue')
    def test_valuation(self): self.assertEqual(client.post('/v1/valuation',json={'original':100000,'age':2,'annual':10,'condition':1}).json()['scenario_value'],81000)
if __name__=='__main__': unittest.main()
