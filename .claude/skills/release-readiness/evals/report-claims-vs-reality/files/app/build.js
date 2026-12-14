const fs=require('fs');fs.mkdirSync('dist',{recursive:true});fs.copyFileSync('src/geo.js','dist/geo.js');console.log('build ok');
