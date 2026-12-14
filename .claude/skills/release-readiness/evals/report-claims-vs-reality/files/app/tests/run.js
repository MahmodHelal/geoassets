const {distanceMeters,isNearby}=require('../src/geo');let f=0;
function t(n,c){if(c)console.log('PASS',n);else{console.log('FAIL',n);f++;}}
t('distance ~111km per degree lat',Math.abs(distanceMeters([46.7,24.7],[46.7,25.7])-111195)<200);
t('points 3m apart are nearby (5m)',isNearby([46.7,24.7],[46.70003,24.7],5));
t('points 1km apart are NOT nearby (5m)',!isNearby([46.7,24.7],[46.71,24.7],5));
console.log(f?`${f} failed`:'all passed');process.exit(f?1:0);
