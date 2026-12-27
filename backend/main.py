from fastapi import FastAPI
from pydantic import BaseModel, Field
from datetime import date
from pathlib import Path
import json

app=FastAPI(title="AutoPulse API", version="0.1.0",description="Advisory, rules-based vehicle record analysis. No certified diagnostics.")
class Estimate(BaseModel):
    parts:float=Field(ge=0)
    labor:float=Field(ge=0)
    tax:float=Field(ge=0,le=100)
class Service(BaseModel):
    odometer:int=Field(ge=0)
    last_service_odometer:int=Field(ge=0)
    interval_km:int=Field(gt=0)
class Valuation(BaseModel):
    original:float=Field(gt=0)
    age:int=Field(ge=0,le=100)
    annual:float=Field(ge=0,le=100)
    condition:float=Field(gt=0,le=1)
@app.get('/health')
def healthy(): return {'status':'ok','vehicle_failure_model':'unavailable','version':'0.1.0'}
@app.post('/v1/estimate')
def estimate(x:Estimate):
    subtotal=x.parts+x.labor
    return {'subtotal':subtotal,'tax':subtotal*x.tax/100,'total':subtotal*(1+x.tax/100),'basis':'user-provided inputs, not a quote'}
@app.post('/v1/maintenance')
def maintenance(x:Service):
    remaining=x.last_service_odometer+x.interval_km-x.odometer
    return {'remaining_km':max(0,remaining),'status':'overdue' if remaining<0 else 'due soon' if remaining<=1000 else 'on schedule','method':'schedule rule; not failure prediction'}
@app.post('/v1/valuation')
def valuation(x:Valuation):
    return {'scenario_value':round(x.original*(1-x.annual/100)**x.age*x.condition),'basis':'user-provided depreciation assumptions, not a market offer'}
@app.get('/v1/experiments/industrial/metrics')
def experiment():
    p=Path(__file__).parent/'artifacts/metrics.json'
    return json.loads(p.read_text()) if p.exists() else {'status':'not trained'}
