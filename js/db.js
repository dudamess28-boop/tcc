/* Firebase (Auth + Firestore). Sem configuração, o app roda em modo local (localStorage). */
let FB=null;
try{
 if(typeof FIREBASE_CONFIG!=='undefined'&&FIREBASE_CONFIG&&typeof firebase!=='undefined'){
  firebase.initializeApp(FIREBASE_CONFIG);
  FB={auth:firebase.auth(),db:firebase.firestore()};
 }
}catch(e){console.warn('Firebase não iniciou',e)}
const Cloud=!!FB;
