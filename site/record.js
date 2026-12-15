const oneLine=value=>String(value??'').replace(/\s+/g,' ').trim();
const escapeLabel=value=>oneLine(value).replace(/[\\[\]]/g,'\\$&');

export function canonicalViewURL(value){
  const url=new URL(value);
  url.searchParams.sort();
  return url.href;
}

export function recordMarkdown({title,question,url,claim,status,sources=[]}){
  const view=canonicalViewURL(url);
  const clean={
    title:oneLine(title),question:oneLine(question),
    claim:{tag:oneLine(claim?.tag),text:oneLine(claim?.text)},
    status:{
      result:oneLine(status?.result),method:oneLine(status?.method),
      assumptions:oneLine(status?.assumptions),limits:oneLine(status?.limits)
    }
  };
  if(!clean.title||!clean.question||!clean.claim.tag||!clean.claim.text||
    Object.values(clean.status).some(value=>!value))throw new TypeError('Incomplete lab record');
  const parameters=[...new URL(view).searchParams].map(([key,value])=>
    `| \`${key.replaceAll('`','')}\` | \`${value.replaceAll('`','')}\` |`);
  const citations=sources.map(source=>{
    const label=escapeLabel(source?.label),href=oneLine(source?.url);
    if(!label||!/^https:\/\//.test(href))throw new TypeError('Invalid record source');
    return `- [${label}](${href})`;
  });
  if(!citations.length)throw new TypeError('Lab record needs a primary source');
  return `# ${clean.title} — lab record

## Investigation

**Question.** ${clean.question}

**Reopen this paused view.** <${view}>

| Parameter | Value |
| --- | --- |
${parameters.length?parameters.join('\n'):'| *(none)* | *(default)* |'}

## Claim at this state

**${clean.claim.tag}.** ${clean.claim.text}

## Scientific status

**Calculated here.** ${clean.status.result}

**Method.** ${clean.status.method}

**Assumptions.** ${clean.status.assumptions}

**Outside the claim.** ${clean.status.limits}

## Primary source${citations.length===1?'':'s'}

${citations.join('\n')}

---

This record is a reproducible view of an educational calculation. The method and claim boundary above travel with the parameters; the display is not experimental evidence or a proof beyond the stated model.
`;
}

export function downloadRecord(filename,markdown){
  const safe=oneLine(filename).replace(/[^a-z0-9._-]+/gi,'-');
  const link=document.createElement('a');
  link.download=safe.endsWith('.md')?safe:safe+'.md';
  link.href=URL.createObjectURL(new Blob([markdown],{type:'text/markdown;charset=utf-8'}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),12000);
}
