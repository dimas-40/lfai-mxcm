// The clipboard and the workbook consume exactly the strings visible in the grid.
// Text cells preserve phone numbers, programme codes and leading zeros.
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const markdown=rows=>rows.map((row,i)=>{
 const line='| '+row.map(s=>s.replaceAll('\\','\\\\').replaceAll('|','\\|').replace(/\r?\n/g,'<br>')).join(' | ')+' |'
 return i?line:line+'\n| '+row.map(()=>'---').join(' | ')+' |'
}).join('\n')
export const tabbed=rows=>rows.map(row=>row.map(s=>s.replace(/[\t\r\n]+/g,' ').replace(/^(\s*[=+@-])/,"'$1")).join('\t')).join('\r\n')
const colors=[['173F38','FFFFFF'],['E4F4EB','105C4B'],['FFFFFF','1D2B33'],['F2F7F6','1D2B33']]
const style=(r,c)=>r===0?0:c===0?1:r%2?2:3
export function excelHTML(rows){
 const body=rows.map((row,r)=>'<tr>'+row.map((s,c)=>{
  const k=style(r,c),[bg,color]=colors[k],width=c?443:150
  return `<td width="${width}" bgcolor="#${bg}" style="width:${width}px;background-color:#${bg};color:#${color};font-family:Malgun Gothic,sans-serif;font-size:11pt;font-weight:${k<2?700:400};border:1px solid #CADCD7;vertical-align:middle;white-space:normal;text-align:left;padding:8px;mso-number-format:'\\@'">${esc(s)}</td>`
 }).join('')+'</tr>').join('')
 return '<html><head><meta charset="utf-8"></head><body><table cellspacing="0" cellpadding="7" style="border-collapse:collapse">'+body+'</table></body></html>'
}
// Small STORE-only ZIP. The six XML parts have no macros, external links or formulae.
function archive(files){
 const utf=new TextEncoder(),parts=[],index=[]
 const u16=n=>Uint8Array.of(n,n>>8)
 const u32=n=>Uint8Array.of(n,n>>8,n>>16,n>>24)
 let offset=0,count=0
 for(const [path,text] of Object.entries(files)){
  const name=utf.encode(path),data=utf.encode(text)
  let crc=-1
  for(const b of data){
   crc^=b
   for(let i=0;i<8;i++)crc=(crc>>>1)^(crc&1?0xedb88320:0)
  }
  const header=[u16(20),u16(0),u16(0),u16(0),u16(33),u32(~crc),u32(data.length),u32(data.length),u16(name.length),u16(0)]
  parts.push(u32(0x04034b50),...header,name,data)
  index.push(u32(0x02014b50),u16(20),...header,u16(0),u16(0),u16(0),u32(0),u32(offset),name)
  offset+=30+name.length+data.length;count++
 }
 const length=index.reduce((n,p)=>n+p.length,0)
 return new Blob([...parts,...index,u32(0x06054b50),u32(0),u16(count),u16(count),u32(length),u32(offset),u16(0)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
const schema='http://schemas.openxmlformats.org/'
const ns=schema+'spreadsheetml/2006/main',rel=schema+'officeDocument/2006/relationships'
const types='application/vnd.openxmlformats-officedocument.spreadsheetml.'
const links=items=>'<Relationships xmlns="'+schema+'package/2006/relationships">'+items.map(([type,path],i)=>`<Relationship Id="rId${i+1}" Type="${rel}/${type}" Target="${path}"/>`).join('')+'</Relationships>'
export function workbook(rows){
 const fonts=colors.map(([,fg],i)=>`<font>${i<2?'<b/>':''}<sz val="11"/><color rgb="FF${fg}"/><name val="Malgun Gothic"/></font>`).join('')
 const fills=colors.map(([bg])=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${bg}"/><bgColor indexed="64"/></patternFill></fill>`).join('')
 const edges=['left','right','top','bottom'].map(x=>`<${x} style="thin"><color rgb="FFCADCD7"/></${x}>`).join('')
 const formats=colors.map((_,k)=>`<xf xfId="0" numFmtId="49" fontId="${k}" fillId="${k+2}" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1" indent="1"/></xf>`).join('')
 const body=rows.map((row,r)=>{
  const height=Math.max(30,12+18*Math.ceil(Math.max(...row.map((s,c)=>[...s].reduce((n,l)=>n+(l.charCodeAt(0)<128?1:2),0)/(c?52:16)))))
  const cells=row.map((s,c)=>`<c r="${String.fromCharCode(65+c)}${r+1}" t="inlineStr" s="${style(r,c)+1}"><is><t xml:space="preserve">${esc(s)}</t></is></c>`).join('')
  return `<row r="${r+1}" ht="${height}" customHeight="1">${cells}</row>`
 }).join('')
 const cols=rows[0].map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${i?64:22}" customWidth="1"/>`).join('')
 return archive({
  '[Content_Types].xml':`<Types xmlns="${schema}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${types}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${types}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${types}styles+xml"/></Types>`,
  '_rels/.rels':links([['officeDocument','xl/workbook.xml']]),
  'xl/_rels/workbook.xml.rels':links([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]),
  'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="MXCM" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  'xl/styles.xml':`<styleSheet xmlns="${ns}"><fonts count="4">${fonts}</fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fills}</fills><borders count="2"><border/><border>${edges}</border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${formats}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${body}</sheetData></worksheet>`
 })
}
