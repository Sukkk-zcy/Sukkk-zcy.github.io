const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/mermaid.core.BGZcuv_f.js","_astro/preload-helper.CVfkMyKi.js","_astro/transform.C0v2qCWc.js","_astro/step.BX9jSvII.js"])))=>i.map(i=>d[i]);
import{_ as p}from"./preload-helper.CVfkMyKi.js";import{i as C}from"./index.DZYlUI8U.js";const t=(...r)=>console.log("[astro-mermaid]",...r),f=(...r)=>console.error("[astro-mermaid]",...r),b=()=>document.querySelectorAll("pre.mermaid").length>0;let c=null;async function k(){return c||(t("Loading mermaid.js..."),c=p(()=>import("./mermaid.core.BGZcuv_f.js").then(r=>r.bJ),__vite__mapDeps([0,1,2,3])).then(async({default:r})=>{const a=[];if(a&&a.length>0){t("Registering",a.length,"icon packs");const o=a.map(e=>e.icons?{name:e.name,icons:e.icons}:{name:e.name,loader:()=>fetch(e.url).then(n=>n.json())});await r.registerIconPacks(o)}return r}).catch(r=>{throw f("Failed to load mermaid:",r),c=null,r}),c)}const m={startOnLoad:!1,theme:"base",securityLevel:"loose",themeVariables:{fontFamily:"Noto Serif SC, ui-serif, Songti SC, SimSun, Georgia, serif",fontSize:"14px",primaryColor:"#f8f1e4",primaryBorderColor:"#d6a06a",primaryTextColor:"#2b231c",lineColor:"#b07d4b",secondaryColor:"#f4e8d6",tertiaryColor:"#eef0e2",secondaryBorderColor:"#dfc39c",tertiaryBorderColor:"#c6cfae",edgeLabelBackground:"#faf6ef",clusterBkg:"#f9f3e9",clusterBorder:"#e0c8a6",titleColor:"#2b231c",mainBkg:"#f8f1e4",nodeBorder:"#d6a06a",nodeTextColor:"#2b231c",actorBkg:"#f8f1e4",actorBorder:"#d6a06a",actorTextColor:"#2b231c",actorLineColor:"#b07d4b",signalColor:"#b07d4b",signalTextColor:"#2b231c",labelBoxBkgColor:"#fbf5ea",labelBoxBorderColor:"#dfc39c",labelTextColor:"#2b231c",loopTextColor:"#2b231c",noteBkgColor:"#efe6d6",noteBorderColor:"#dcc3a2",noteTextColor:"#2b231c",activationBkgColor:"#f2e4cf",activationBorderColor:"#d6a06a",sequenceNumberColor:"#fffaf3",sectionBkgColor:"#f8f1e4",altSectionBkgColor:"#fbf6ee",sectionBkgColor2:"#f5ead8",excludeBkgColor:"#f2ece2",taskBorderColor:"#b07d4b",taskBkgColor:"#f2e4cf",taskTextLightColor:"#fffaf3",taskTextColor:"#2b231c",taskTextDarkColor:"#2b231c",todayLineColor:"#c2410c",gridColor:"#e9dfcf",border1:"#d6a06a",border2:"#dfc39c",border3:"#c6cfae",border4:"#a8c0a0",border5:"#e0c48a",border6:"#cbb79a",border7:"#d8b0a0",border8:"#b6c3bd",border9:"#d8c6c6",background:"#f5f0eb"},flowchart:{curve:"basis",nodeSpacing:50,rankSpacing:45,padding:8,htmlLabels:!0,useMaxWidth:!1,nodeMinWidth:120},sequence:{mirrorActors:!1,useMaxWidth:!1,actorMargin:60,boxMargin:12,messageMargin:40,width:160},gantt:{useMaxWidth:!1,barHeight:28},pie:{useMaxWidth:!1},er:{useMaxWidth:!1}},y={light:"default",dark:"dark"};async function l(){t("Initializing mermaid diagrams...");const r=document.querySelectorAll("pre.mermaid");if(t("Found",r.length,"mermaid diagrams"),r.length===0)return;const a=await k();let o=m.theme;{const e=document.documentElement.getAttribute("data-theme"),n=document.body.getAttribute("data-theme");o=y[e||n]||m.theme,t("Using theme:",o,"from",e?"html":"body")}a.initialize({...m,theme:o,gitGraph:{mainBranchName:"main",showCommitLabel:!0,showBranches:!0,rotateCommitLabel:!0}});for(const e of r){if(e.hasAttribute("data-processed"))continue;e.hasAttribute("data-diagram")||e.setAttribute("data-diagram",e.textContent||"");const n=e.getAttribute("data-diagram")||"",i="mermaid-"+Math.random().toString(36).slice(2,11);t("Rendering diagram:",i);try{const s=document.getElementById(i);s&&s.remove();const{svg:d}=await a.render(i,n);e.innerHTML=d,e.setAttribute("data-processed","true"),t("Successfully rendered diagram:",i)}catch(s){f("Mermaid rendering error for diagram:",i,s);const d=document.createElement("div");d.style.cssText="color: red; padding: 1rem; border: 1px solid red; border-radius: 0.5rem;";const g=document.createElement("strong");g.textContent="Error rendering diagram:";const u=document.createElement("span");u.textContent=" "+(s.message||"Unknown error"),d.appendChild(g),d.appendChild(u),e.textContent="",e.appendChild(d),e.setAttribute("data-processed","true")}}}b()?(t("Mermaid diagrams detected on initial load"),l()):t("No mermaid diagrams found on initial load");{const r=new MutationObserver(a=>{for(const o of a)o.type==="attributes"&&o.attributeName==="data-theme"&&(document.querySelectorAll("pre.mermaid[data-processed]").forEach(e=>{e.removeAttribute("data-processed")}),l())});r.observe(document.documentElement,{attributes:!0,attributeFilter:["data-theme"]}),r.observe(document.body,{attributes:!0,attributeFilter:["data-theme"]})}document.addEventListener("astro:after-swap",()=>{t("View transition detected"),b()&&l()});const h=document.createElement("style");h.textContent=`
            /* Prevent layout shifts by setting minimum height */
            pre.mermaid {
              display: flex;
              justify-content: center;
              align-items: center;
              margin: 2rem 0;
              padding: 1rem;
              background-color: transparent;
              border: none;
              overflow: auto;
              min-height: 200px; /* Prevent layout shift */
              position: relative;
            }
            
            /* Loading state with skeleton loader */
            pre.mermaid:not([data-processed]) {
              background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
              background-size: 200% 100%;
              animation: shimmer 1.5s infinite;
            }
            
            /* Dark mode skeleton loader */
            [data-theme="dark"] pre.mermaid:not([data-processed]) {
              background: linear-gradient(90deg, #2a2a2a 25%, #3a3a3a 50%, #2a2a2a 75%);
              background-size: 200% 100%;
            }
            
            @keyframes shimmer {
              0% {
                background-position: -200% 0;
              }
              100% {
                background-position: 200% 0;
              }
            }
            
            /* Show processed diagrams with smooth transition */
            pre.mermaid[data-processed] {
              animation: none;
              background: transparent;
              min-height: auto; /* Allow natural height after render */
            }
            
            /* Ensure responsive sizing for mermaid SVGs */
            pre.mermaid svg {
              max-width: 100%;
              height: auto;
            }
            
            /* Optional: Add subtle background for better visibility */
            @media (prefers-color-scheme: dark) {
              pre.mermaid[data-processed] {
                background-color: rgba(255, 255, 255, 0.02);
                border-radius: 0.5rem;
              }
            }
            
            @media (prefers-color-scheme: light) {
              pre.mermaid[data-processed] {
                background-color: rgba(0, 0, 0, 0.02);
                border-radius: 0.5rem;
              }
            }
            
            /* Respect user's color scheme preference */
            [data-theme="dark"] pre.mermaid[data-processed] {
              background-color: rgba(255, 255, 255, 0.02);
              border-radius: 0.5rem;
            }
            
            [data-theme="light"] pre.mermaid[data-processed] {
              background-color: rgba(0, 0, 0, 0.02);
              border-radius: 0.5rem;
            }
          `;document.head.appendChild(h);C();
