export const SECTION_DEFINITIONS = Object.freeze([
  {id:"library-queue",label:"ライブラリ・NEXT UP"},
  {id:"collection",label:"コレクション"},
  {id:"history",label:"再生履歴・統計"},
  {id:"preferences",label:"設定・テーマ"},
  {id:"migration",label:"データ移行"}
]);
const IDS=SECTION_DEFINITIONS.map(x=>x.id);
export function normalizeSectionLayout(raw={}){
  const visible=Array.isArray(raw.visible)?raw.visible.filter(id=>IDS.includes(id)):IDS;
  const order=Array.isArray(raw.order)?raw.order.filter((id,i,a)=>IDS.includes(id)&&a.indexOf(id)===i):[];
  return {visible:[...new Set(visible)],order:[...order,...IDS.filter(id=>!order.includes(id))]};
}
export function applySectionLayout(root,raw){
  const config=normalizeSectionLayout(raw);
  const nodes=new Map([...root.querySelectorAll("[data-custom-section]")].map(node=>[node.dataset.customSection,node]));
  for(const id of config.order){const node=nodes.get(id);if(!node)continue;node.hidden=!config.visible.includes(id);const footer=root.querySelector("footer");root.insertBefore(node,footer??null);}
  return config;
}
export function renderSectionCustomizer(container,raw,{onChange=()=>{}}={}){
  if(!container)return;
  let config=normalizeSectionLayout(raw);
  const draw=()=>{
    container.replaceChildren();
    for(const id of config.order){const def=SECTION_DEFINITIONS.find(x=>x.id===id);if(!def)continue;
      const row=document.createElement("div");row.className="section-config-row";
      const label=document.createElement("label");const check=document.createElement("input");check.type="checkbox";check.checked=config.visible.includes(id);check.addEventListener("change",()=>{config.visible=check.checked?[...config.visible,id]:config.visible.filter(x=>x!==id);config=normalizeSectionLayout(config);onChange(config);draw();});label.append(check,document.createTextNode(def.label));
      const actions=document.createElement("span");actions.className="section-order-actions";
      for(const [caption,delta] of [["↑",-1],["↓",1]]){const button=document.createElement("button");button.type="button";button.className="secondary-button";button.textContent=caption;button.setAttribute("aria-label",`${def.label}を${delta<0?"上":"下"}へ移動`);const index=config.order.indexOf(id);button.disabled=index+delta<0||index+delta>=config.order.length;button.addEventListener("click",()=>{const next=[...config.order];const target=index+delta;[next[index],next[target]]=[next[target],next[index]];config=normalizeSectionLayout({...config,order:next});onChange(config);draw();});actions.append(button);}
      row.append(label,actions);container.append(row);
    }
  };draw();return {get value(){return config;}};
}
