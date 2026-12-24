// THAC0 lines that list a value per Hit Dice, such as "2 HD: 19; 3-4 HD: 17" or "17 (4 HD); 15 (5-6 HD)".
// Returns the value for these Hit Dice, or undefined when the line is not such a table.
export function thac0For(text,hd){
 const rows=[];
 for(const part of String(text??"").split(";")){
  const before=/^\D*?(\d+)[^:;]*?(?:HD|Hit Dice|\bD)\s*:?\s*(\d+)\s*$/i.exec(part)??/^\s*(\d+)\+\d+[^:]*:\s*(\d+)\s*$/.exec(part);
  const after=/^\s*(\d+)\s*\((?:if |at )?(\d+)[^)]*HD\)\s*$/i.exec(part);
  if(!before&&!after)return;
  rows.push(before?[Number(before[1]),Number(before[2])]:[Number(after[2]),Number(after[1])]);
 }
 return (rows.findLast(([from])=>from<=hd)??rows[0])?.[1];
}
