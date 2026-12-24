// Reads XP lines that are more than one plain number, such as "7 HD: 975; 8 HD: 1,400",
// "1,400 (5 HD); 3,000 (7 HD)", "Normal: 120; Guard: 175" or "175-975".
// Returns undefined when the line is a plain number or gives no value to choose.
const row=/^(?:HD )?(\d+)(?:\+\d+)?(?:(?:-| or | to )\d+(?:\+\d+)?)? ?(?:HD\b|Hit Dice|Hit Die|Dice)?:? (\d+)\b/i;
const after=/^(\d+) \(?(?:at )?(\d+) HD/i;
const kind=/^(?!HD\b|Base\b|As per\b)([a-z][a-z .,/-]*?):? (\d{2,})(?! ?HD\b)/i;
const usual=/^(?:others|normal)\b/i;
// Entries whose source leaves the line empty or prints a value for each age: the adult value.
const printed={"snake-0-0":650,"snake-0-1":975,"snake-0-2":175,"snake-0-3":650,"snake-0-4":175,"snake-0-5":175,"snake-0-6":420,"snake-0-7":3000,"snake-0-8":650};
export function xpFor(text,hd,id=""){
 if(Object.hasOwn(printed,id))return printed[id];
 const parts=String(text??"").replace(/(\d),(?=\d{3}\b)/g,"$1").split(";").map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean);
 const lead=parts[0]??"",rows=[];
 for(const part of parts){
  const a=/HD|Dic?e|:/i.test(part)&&row.exec(part),b=after.exec(part);
  if(b)rows.push([Number(b[2]),Number(b[1])]);
  else if(a)rows.push([Number(a[1]),Number(a[2])]);
 }
 const from=Math.max(...rows.map(([n])=>n).filter(n=>n<=hd)),fits=rows.find(([n])=>n===from);
 if(rows.length&&(row.test(lead)||after.test(lead)))return (fits??rows[0])[1];
 const named=parts.map(p=>[p,kind.exec(p)]).filter(([,m])=>m);
 if(kind.test(lead))return fits?.[1]??Number((named.find(([p])=>usual.test(p))??named[0])[1][2]);
 const counted=/^\d+ [a-z]+: (\d+)/i.exec(lead);
 if(counted)return Number(counted[1]);
 const range=/^(\d+)-(\d+)$/.exec(lead);
 return range&&Number(range[1])<Number(range[2])?Number(range[1]):undefined;
}
