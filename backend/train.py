"""Experimental industrial maintenance benchmark only; NOT a road vehicle model."""
import json, pathlib
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder,StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.metrics import balanced_accuracy_score, f1_score, average_precision_score, roc_auc_score, confusion_matrix
root=pathlib.Path(__file__).parent
data=pd.read_csv(root/'data/ai4i2020.csv')
features=['Type','Air temperature [K]','Process temperature [K]','Rotational speed [rpm]','Torque [Nm]','Tool wear [min]']
X=data[features]; y=data['Machine failure']
X_dev,X_test,y_dev,y_test=train_test_split(X,y,test_size=.2,stratify=y,random_state=42)
X_train,X_val,y_train,y_val=train_test_split(X_dev,y_dev,test_size=.25,stratify=y_dev,random_state=42)
models={'logistic':LogisticRegression(max_iter=1500,class_weight='balanced'),'random_forest':RandomForestClassifier(n_estimators=80,min_samples_leaf=3,class_weight='balanced',random_state=42,n_jobs=1),'gradient_boosting':HistGradientBoostingClassifier(random_state=42,class_weight='balanced')}
def pipeline(model):
    return Pipeline([('prep',ColumnTransformer([('type',OneHotEncoder(handle_unknown='ignore',sparse_output=False),['Type']),('num',StandardScaler(),features[1:])])),('model',model)])
def metrics(p,X,y):
    probs=p.predict_proba(X)[:,1];pred=p.predict(X)
    return dict(balanced_accuracy=balanced_accuracy_score(y,pred),f1=f1_score(y,pred),average_precision=average_precision_score(y,probs),roc_auc=roc_auc_score(y,probs),confusion_matrix=confusion_matrix(y,pred).tolist())
scores={}
for name,m in models.items():
    p=pipeline(m);p.fit(X_train,y_train);scores[name]=metrics(p,X_val,y_val)
winner=max(scores,key=lambda n:scores[n]['average_precision'])
final=pipeline(models[winner]);final.fit(X_dev,y_dev)
report={'dataset':'UCI AI4I 2020 synthetic industrial benchmark, DOI 10.24432/C5HS5C','license':'CC BY 4.0','road_vehicle_validity':False,'split':{'train':len(X_train),'validation':len(X_val),'held_out_test':len(X_test)},'selected_model':winner,'validation':scores,'held_out_test':metrics(final,X_test,y_test),'excluded_features':'IDs and component failure labels (target leakage)','warning':'Random stratified benchmark split; not field validation nor a road vehicle failure predictor.'}
root.joinpath('artifacts').mkdir(exist_ok=True)
joblib.dump(final,root/'artifacts/industrial_experiment.joblib')
(root/'artifacts/metrics.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
