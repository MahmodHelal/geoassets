// distance in meters between two [lon,lat] points
function distanceMeters(a,b){const R=6371000,t=x=>x*Math.PI/180;const dLat=t(b[1]-a[1]),dLon=t(b[0]-a[0]);
 const h=Math.sin(dLat/2)**2+Math.cos(t(a[1]))*Math.cos(t(b[1]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
// BUG: compares in degrees-ish units instead of meters
function isNearby(a,b,limitMeters){return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]) < limitMeters;}
module.exports={distanceMeters,isNearby};
