"""Synthetic scenario experiments, not vehicle failure or market models."""
import json
from pathlib import Path
import numpy as np
from sklearn.linear_model import LogisticRegression,Ridge
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score,mean_absolute_error,roc_auc_score
rng=np.random.default_rng(4128)
n=3600
age=rng.uniform(0,18,n);km=rng.uniform(0,180000,n)/1000;over=rng.uniform(0,2,n);service=rng.integers(0,2,n);rough=rng.integers(0,2,n);battery=rng.uniform(0,7,n)
Xrisk=np.c_[age,km,over,service,rough,battery]
p=1/(1+np.exp(-(-3.4+.075*age+.009*km+1.35*over+.9*service+.38*rough+.21*battery)))
yrisk=rng.binomial(1,p)
kind=rng.integers(0,3,n);category=rng.integers(0,4,n);shop=rng.integers(0,2,n)
Xcost=np.c_[age,km,kind,category,shop,kind**2,category**2]
ycost=np.maximum(300,850+110*age+8*km+850*kind+900*category+750*shop+250*category**2+170*kind**2+rng.normal(0,450,n))
orig=rng.uniform(50000,2500000,n);condition=rng.uniform(.35,1,n);owners=rng.integers(1,5,n);accident=rng.integers(0,2,n)
Xval=np.c_[age,km,condition,owners,accident,age**2]
yval=np.clip((.95-.044*age-.0014*km+.24*(condition-1)-.035*(owners-1)-.13*accident+.0009*age**2+rng.normal(0,.045,n)),.03,1)
def fit(X,y,names,classification=False):
 train,test=train_test_split(np.arange(len(X)),test_size=.25,random_state=42,stratify=y if classification else None)
 scaler=StandardScaler().fit(X[train]);a=scaler.transform(X[train]);b=scaler.transform(X[test]);m=LogisticRegression(max_iter=800) if classification else Ridge(alpha=2)
 m.fit(a,y[train]);pred=m.predict(b)
 if classification:
  prob=m.predict_proba(b)[:,1];metrics={"accuracy":float(accuracy_score(y[test],pred)),"roc_auc":float(roc_auc_score(y[test],prob))}
 else:metrics={"mae":float(mean_absolute_error(y[test],pred)),"abs_error_p90":float(np.quantile(np.abs(y[test]-pred),.9))}
 return dict(features=names,mean=scaler.mean_.tolist(),scale=scaler.scale_.tolist(),coef=np.ravel(m.coef_).tolist(),bias=float(np.ravel(m.intercept_)[0]),train=int(len(train)),test=int(len(test)),metrics=metrics)
out={"description":"Synthetic scenarios with constructed labels/targets; not road-vehicle failure or market evidence.","risk":fit(Xrisk,yrisk,['age','odometer_k','overdueRatio','noServiceHistory','roughUse','batteryAge'],True),"cost":fit(Xcost,ycost,['age','odometer_k','vehicleClass','serviceCategory','workshop','vehicleClassSquared','serviceCategorySquared']),"valuation":fit(Xval,yval,['age','odometer_k','condition','owners','accident','ageSquared'])}
Path(__file__).parent.parent.joinpath('lib/tabular-models.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v['metrics'] for k,v in out.items() if isinstance(v,dict)},indent=2))
