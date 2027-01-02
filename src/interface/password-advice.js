// Advisory only. Never change the input or pass this comparison form to derivation.
function passwordAdvice(value){
 if(!value)return '';
 // Work on individual Unicode characters. Do not retain the password in RegExp.input.
 const chars=Array.from(value.normalize('NFKC').trim()).filter(ch=>!/^\p{Cf}$/u.test(ch));
 if(chars.length<12)return 'Слабый мастер-пароль. Для нового кошелька используйте не менее 12 символов.';
 const lower=chars.join('').toLowerCase();
 const compact=Array.from(lower).filter(ch=>ch==='@'||/[\p{L}\p{N}]/u.test(ch)).join('');
 const predictable='Слабый мастер-пароль. Для нового кошелька избегайте повторов и простых последовательностей.';
 // Check bounded periods without backtracking on pasted text.
 function repeats(text){
  for(let n=1;n<=Math.min(24,Math.floor(text.length/2));n++){
   if(text.slice(n)===text.slice(0,-n))return true;
  }
  return false;
 }
 if(new Set(lower).size<=3||repeats(lower)||(compact.length>=8&&repeats(compact)))return predictable;
 const runs=['0123456789','abcdefghijklmnopqrstuvwxyz','абвгдеёжзийклмнопрстуфхцчшщъыьэюя',
             'абвгдежзийклмнопрстуфхцчшщъыьэюя','qwertyuiopasdfghjklzxcvbnm','йцукенгшщзхъфывапролджэячсмитьбю'];
 function simpleRun(text){
  if(text.length<5)return false;
  return runs.some(row=>{
   const sequence=row+row;
   return sequence.includes(text)||Array.from(sequence).reverse().join('').includes(text);
  });
 }
 let first=0,last=compact.length;
 while(first<last&&/[0-9]/.test(compact[first]))first++;
 while(last>first&&/[0-9]/.test(compact[last-1]))last--;
 const stem=compact.slice(first,last);
 if(simpleRun(compact)||simpleRun(stem))return predictable;
 const common=['password','passw0rd','p@ssword','p@ssw0rd','qwerty','letmein','welcome','iloveyou',
               'admin','administrator','testpassword','patternseed','timebtc','bitcoin','пароль','йцукен','привет'];
 if(common.includes(stem))
  return 'Слабый мастер-пароль. Для нового кошелька выберите менее предсказуемый мастер-пароль.';
 return '';
}
function updatePasswordWarning(){
 const message=passwordAdvice($('password').value),region=$('passwordWarning');
 const text=message?tr(message)+' '+tr('При восстановлении введите исходный мастер-пароль.'):'';
 if(region.textContent!==text)region.textContent=text;
}
