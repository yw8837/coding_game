/** A proper name can be typed in any of the game's supported languages. */
export function isCafeName(text:string):boolean{
 // Normalize only for comparison. Never rewrite a customer's heading or the saved HTML.
 // An ASCII word boundary rejects “Café” by itself and accepts the plural “Cafés”.
 const name=text.normalize('NFKC');
 return /모노\s*카페|モノ\s*カフェ|莫[诺諾]\s*咖啡(?:馆|館)?/u.test(name)||
  /(?:^|[^\p{Script=Latin}\p{M}\p{N}_])mono\s+caf[eé](?![\p{Script=Latin}\p{M}\p{N}_])/iu.test(name);
}
