

window.tailwind=window.tailwind||{};
window.tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter','system-ui','sans-serif'],
        mono: ['JetBrains Mono','monospace'],
      }
    }
  }
}

// ==================== DATABASE ====================
// Uses REST API (js/api.js) backed by SQLite on the server
const db=api;

// ==================== DEFAULTS ====================
const DEFAULT_PROVIDERS={
  remote_openai:{name:'OpenAI (Remote)',base_url:'https://api.openai.com/v1',api_key:'',model:'gpt-4.1-mini',defaults:{temperature:0.2,max_tokens:4000}},
  laptop_local:{name:'LM Studio (Local)',base_url:'http://127.0.0.1:1234/v1',api_key:'',model:'qwen3.6-27b-neo-code-di-imatrix-max',defaults:{temperature:0.2,max_tokens:4000}},
  structurer_local:{name:'Osmosis Structurer',base_url:'http://127.0.0.1:1234/v1',api_key:'',model:'osmosis-ai/Osmosis-Structure-0.6B',defaults:{temperature:0,max_tokens:4000}}
};
const DEFAULT_ROUTING={route12:'laptop_local',route36:'laptop_local',structurer:''};

const STAGE_DEFS=[
  {id:1,name:'Signal Extraction',role:'Senior Product Strategist',description:'Extract structured signals from raw client input',input_keys:['raw_message','live_notes'],output_schema:{stated_goals:[],implied_goals:[],business_model_assumptions:[],budget_signals:[],technical_unknowns:[],risk_indicators:[],perceived_vs_actual_need:{they_think:'',they_need:''},questions_to_ask_next:[],internal_summary:'',client_safe_summary:''}},
  {id:2,name:'Intent Synthesis',role:'AI Product Architect',description:'Synthesize signals and call notes into clarified intent',input_keys:['raw_message','stage_1_signal','live_notes','phone_notes'],output_schema:{product_intention:'',target_user:'',core_problem_statement:'',constraints:{budget:'',timeline:'',technical_skill:'',risk_tolerance:''},unknowns_to_clarify:[],questions_to_ask_next:[],internal_summary:'',client_safe_summary:''}},
  {id:3,name:'MVP Module Definition',role:'Systems Architect',description:'Define functional modules for the MVP',input_keys:['stage_2_intent'],output_schema:{modules:[{name:'',responsibilities:[],data_inputs:[],data_outputs:[],dependencies:[],in_scope:true}],out_of_scope:[]}},
  {id:4,name:'Scope & Assumptions Gate',role:'Discovery Scope Reviewer',description:'Confirm project scope, assumptions, exclusions, non-functional requirements, and client decisions before technical architecture is selected',input_keys:['raw_message','live_notes','phone_notes','stage_1_signal','stage_2_intent','stage_3_modules'],output_schema:{confirmed_scope:[{item:'',rationale:'',source:'client_explicit|consultant_inference|llm_inference'}],excluded_scope:[{item:'',rationale:'',defer_until:'never|later_phase|after_validation|client_decision'}],key_assumptions:[{assumption:'',confidence:'low|medium|high',impact_if_wrong:'',how_to_validate:''}],client_decisions_required:[{decision:'',why_it_matters:'',options:[],recommended_default:''}],non_functional_requirements:{expected_users:'',expected_data_volume:'',performance_expectations:'',privacy_requirements:'',security_requirements:'',backup_restore_expectations:'',auditability_expectations:'',accessibility_expectations:'',device_browser_expectations:'',integration_expectations:''},estimate_sensitivity:[{factor:'',effect_on_cost_or_timeline:'',mitigation:''}],scope_risk_notes:'',client_safe_scope_summary:''}},
  {id:5,name:'Technology Stack',role:'Solutions Architect',description:'Select the technology stack, database, and infrastructure',input_keys:['stage_4_scope','stage_3_modules','stage_2_intent'],output_schema:{frontend:{framework:'',language:'',ui_library:'',rationale:''},backend:{framework:'',language:'',architecture_style:'',rationale:''},database:{type:'',name:'',rationale:''},infrastructure:{hosting:'',ci_cd:'',key_services:[]},llm_layer:{provider:'',model_strategy:'',context_injection_points:[]},architecture_diagram:''}},
  {id:6,name:'Data Model',role:'Data Architect',description:'Design the database schema and entity relationships',input_keys:['stage_5_tech_stack','stage_4_scope','stage_3_modules'],output_schema:{entities:[{name:'',description:'',table_name:'',ownership_model:'global|single_owner|organization_owned|shared',attributes:[{name:'',type:'',primary_key:false,foreign_key:'',required:false,description:''}],relationships:[{type:'one-to-many|many-to-many|one-to-one',target:'',foreign_key:'',description:''}]}],enums:[{name:'',values:[''],description:''}],indexes:[{table:'',columns:[],unique:false,description:''}],data_retention_notes:'',privacy_notes:'',er_diagram:''}},
  {id:7,name:'Screens, APIs & Permissions',role:'Product Engineer',description:'Design screen layouts, wireframes, API endpoints, and permission boundaries',input_keys:['stage_6_data_model','stage_5_tech_stack','stage_4_scope','stage_3_modules'],output_schema:{screens:[{name:'',description:'',route:'',layout:'single-column|two-column|dashboard|modal|list',wireframe:'',components:[{type:'header|form|table|card|chart|nav|button|list|modal|search|sidebar|footer',label:'',description:'',fields:[{name:'',type:'text|email|password|number|select|checkbox|textarea|date|file|toggle',required:false}]}]}],api_endpoints:[{method:'GET|POST|PUT|DELETE',path:'',description:'',request_body:'',response:'',auth_required:false}],roles_and_permissions:[{role:'',description:'',can_view:[],can_create:[],can_edit:[],can_delete:[],restrictions:[],notes:''}],permission_matrix_notes:'',user_flows:[{name:'',description:'',steps:['']}],user_flow_diagram:''}},
  {id:8,name:'Risk Register',role:'Technical Risk Auditor',description:'Identify and assess project risks',input_keys:['stage_7_screens','stage_6_data_model','stage_5_tech_stack','stage_4_scope'],output_schema:{risks:[{category:'technical|ux|ai|budget|timeline|scope|security|data|integration|adoption',description:'',impact_level:'low|medium|high',likelihood:'low|medium|high',mitigation_strategy:'',owner:'consultant|client|developer|shared'}]}},
  {id:9,name:'Execution Plan',role:'Engineering Program Manager',description:'Create phased execution roadmap',input_keys:['stage_8_risks','stage_7_screens','stage_6_data_model','stage_3_modules'],output_schema:{phases:[{phase_number:1,deliverables:[],acceptance_criteria:[],technical_milestones:[],testability_conditions:[]}]}},
  {id:10,name:'Implementation Backlog & Test Plan',role:'Implementation Planner',description:'Create an implementation backlog, task dependencies, and test plan for a developer or coding agent',input_keys:['stage_9_execution','stage_8_risks','stage_7_screens','stage_6_data_model','stage_5_tech_stack','stage_4_scope','stage_3_modules'],output_schema:{epics:[{name:'',description:'',stories:[{title:'',user_story:'',acceptance_criteria:[],dependencies:[],priority:'must|should|could',estimated_effort:'small|medium|large',implementation_notes:''}]}],task_dependencies:[{task:'',depends_on:[],reason:''}],first_build_sequence:[{step_number:1,task:'',expected_outcome:'',files_or_areas_likely_touched:[]}],test_plan:{smoke_tests:[],happy_path_tests:[],edge_case_tests:[],api_tests:[],ui_tests:[],data_validation_tests:[],llm_failure_tests:[],export_import_tests:[],acceptance_test_checklist:[]},agent_instructions:[{instruction:'',rationale:''}],implementation_risks:[{risk:'',mitigation:''}]}}
];

// ==================== PROMPTS ====================
function buildPrompt(stageId,inputs){
  const p={
    1:`You are a senior product strategist. Analyze the following client inquiry.

<client_input>
${inputs.raw_message||''}
</client_input>

Live discovery notes:
${inputs.live_notes||'(none provided)'}

Return a JSON object with exactly these keys:
1. stated_goals — array of strings
2. implied_goals — array of strings
3. business_model_assumptions — array of strings
4. budget_signals — array of strings
5. technical_unknowns — array of strings
6. risk_indicators — array of strings
7. perceived_vs_actual_need — object with keys "they_think" and "they_need"
8. questions_to_ask_next — array of specific questions the consultant should ask next to clarify the client's need
9. internal_summary — candid string useful to the consultant
10. client_safe_summary — diplomatic string suitable to show the client

Be thorough but concise. Every array should have at least 2-3 items.
internal_summary should be candid and useful to the consultant.
client_safe_summary should say the same thing diplomatically in language suitable to show the client.
Questions should be short, direct, and suitable to ask a real client.`,
    2:`You are an AI product architect. Below is:
1. Original client inquiry
2. Structured signal extraction from that inquiry
3. Live discovery notes captured while speaking with the client
4. Human conversation notes from a follow-up call

<client_input>
${inputs.raw_message||''}
</client_input>

Signal extraction:
${JSON.stringify(inputs.stage_1_signal||{},null,2)}

Live discovery notes:
${inputs.live_notes||'(none provided)'}

Phone/call notes:
${inputs.phone_notes||'(none provided)'}

Synthesize into a single Clarified Intent Block. Return JSON with exactly these keys:
- product_intention (string)
- target_user (string)
- core_problem_statement (string)
- constraints (object with keys: budget, timeline, technical_skill, risk_tolerance)
- unknowns_to_clarify (array of strings)
- questions_to_ask_next (array of practical follow-up questions needed before scope, estimate, or architecture can be trusted)
- internal_summary (candid string useful to the consultant)
- client_safe_summary (diplomatic string suitable to show the client)

The constraints object values should be descriptive strings, not just numbers.
internal_summary should be candid and useful to the consultant.
client_safe_summary should say the same thing diplomatically in language suitable to show the client.
Questions should be short, direct, and suitable to ask a real client.`,
    3:`You are a systems architect. Given the clarified product intention below:

${JSON.stringify(inputs.stage_2_intent||{},null,2)}

Design the MVP functional modules.
Rules:
- Only include features necessary for first release
- Separate in-scope vs out-of-scope
- Avoid overengineering
- Make modules as independent as possible

Return JSON with exactly these keys:
- modules (array of objects, each with: name, responsibilities[], data_inputs[], data_outputs[], dependencies[], in_scope:boolean)
- out_of_scope (array of strings)

Aim for 3-7 modules.`,
    4:`You are a discovery scope reviewer. Below are the outputs from signal extraction, intent synthesis, and MVP module definition. Your job is to lock scope before any architecture or technology decisions are made.

Signal extraction:
${JSON.stringify(inputs.stage_1_signal||{},null,2)}

Clarified intent:
${JSON.stringify(inputs.stage_2_intent||{},null,2)}

MVP modules:
${JSON.stringify(inputs.stage_3_modules||{},null,2)}

<client_input>
${inputs.raw_message||''}
</client_input>

Live discovery notes:
${inputs.live_notes||'(none provided)'}

Phone/call notes:
${inputs.phone_notes||'(none provided)'}

Return a JSON object with exactly these keys:
- confirmed_scope — array of objects, each with: item (string), rationale (string), source (one of "client_explicit", "consultant_inference", "llm_inference")
- excluded_scope — array of objects, each with: item (string), rationale (string), defer_until (one of "never", "later_phase", "after_validation", "client_decision")
- key_assumptions — array of objects, each with: assumption (string), confidence (one of "low", "medium", "high"), impact_if_wrong (string), how_to_validate (string)
- client_decisions_required — array of objects, each with: decision (string), why_it_matters (string), options (array of strings), recommended_default (string)
- non_functional_requirements — object with keys: expected_users, expected_data_volume, performance_expectations, privacy_requirements, security_requirements, backup_restore_expectations, auditability_expectations, accessibility_expectations, device_browser_expectations, integration_expectations (all strings)
- estimate_sensitivity — array of objects, each with: factor (string), effect_on_cost_or_timeline (string), mitigation (string)
- scope_risk_notes — string (any risks to scope stability)
- client_safe_scope_summary — diplomatic string suitable to show the client summarizing what is in scope, what is not, and what needs their decision

Be thorough. Every array should have at least 2-3 items. This is a checkpoint — downstream stages depend on it.`,
    5:`You are a solutions architect. Select the best-fit technology stack for this project.

Scope & Assumptions:
${JSON.stringify(inputs.stage_4_scope||{},null,2)}

Modules:
${JSON.stringify((inputs.stage_3_modules||{}).modules||[],null,2)}

Clarified Intent:
${JSON.stringify(inputs.stage_2_intent||{},null,2)}

IMPORTANT: The scope gate above may contain excluded_scope items, unresolved client_decisions_required, non_functional_requirements, and estimate_sensitivity factors. You MUST:
- Avoid choosing architecture that depends on unresolved client decisions unless you call that out clearly
- Consider the non_functional_requirements (expected users, data volume, performance, privacy, security)
- Respect excluded scope — do not design for excluded features
- Note any estimate sensitivity factors that affect your stack choices

Return a JSON object with exactly these keys:
- frontend — object with keys: framework (e.g. React, Vue, Svelte, Next.js), language (e.g. TypeScript, JavaScript), ui_library (e.g. Tailwind, Shadcn, MUI), rationale (why this stack fits the project)
- backend — object with keys: framework (e.g. Express, FastAPI, NestJS, Rails), language (e.g. TypeScript, Python, Ruby), architecture_style (e.g. REST, GraphQL, serverless), rationale (why this backend fits)
- database — object with keys: type (e.g. relational, document, key-value, graph), name (e.g. PostgreSQL, MongoDB, SQLite, Redis), rationale (why this database fits the data model and scale)
- infrastructure — object with keys: hosting (e.g. AWS, Vercel, Railway, self-hosted), ci_cd (e.g. GitHub Actions, CircleCI), key_services (array of services like S3, CloudFront, etc.)
- llm_layer — object with keys: provider (e.g. OpenAI, Anthropic, self-hosted), model_strategy (e.g. single model, fine-tuned, multi-model routing), context_injection_points (array of where LLM is used in the app)
- architecture_diagram — a Mermaid flowchart diagram (using \`\`\`mermaid syntax) showing how the frontend, backend, database, LLM layer, and external services connect. Use subgraphs for each layer. Label arrows with data flow (e.g. "REST API", "SQL queries", "embeddings").

Be specific. Name actual technologies, not categories. Justify each choice. Constraint: Keep this MVP-realistic. Prefer proven, simple stacks over cutting-edge. All fields are required.`,
    6:`You are a data architect. Design the complete database schema for this project.

Tech Stack:
${JSON.stringify(inputs.stage_5_tech_stack||{},null,2)}

Scope & Assumptions:
${JSON.stringify(inputs.stage_4_scope||{},null,2)}

Modules:
${JSON.stringify((inputs.stage_3_modules||{}).modules||[],null,2)}

IMPORTANT: Consider ownership_model, data_retention, privacy, and auditability from the scope gate above.

CRITICAL — Review every module from Stage 3 above. Each module requires its own set of entities. Do NOT just define the obvious top-level entities (e.g. User, Project). You must also include: supporting entities (e.g. Transaction, ExpenseCategory, CategoryRule, InvoiceLineItem, SyncJob, AuditLog), join/junction tables for many-to-many relationships, and any lookup or configuration tables the modules need. If a module mentions a concept, there MUST be an entity for it.

Return a JSON object with exactly these keys:
- entities — array of entity objects, each with:
  - name (string, PascalCase entity name)
  - description (string, what this entity represents)
  - table_name (string, snake_case table name)
  - ownership_model (one of "global", "single_owner", "organization_owned", "shared")
  - attributes — array of attribute objects, each with: name (string), type (string like varchar(255), text, integer, decimal, boolean, timestamp, uuid, jsonb, enum), primary_key (boolean), foreign_key (string, table.column or empty), required (boolean), description (string)
  - relationships — array of relationship objects, each with: type (one-to-many|many-to-many|one-to-one), target (entity name), foreign_key (column name), description (string)
- enums — array of enum objects, each with: name (string), values (array of strings), description (string)
- indexes — array of index objects, each with: table (string), columns (array of strings), unique (boolean), description (string)
- data_retention_notes (string — how long data is kept, archival rules, deletion rules)
- privacy_notes (string — what data is sensitive, how it is protected)
- er_diagram — a Mermaid erDiagram (using \`\`\`mermaid syntax) showing all entities as tables with their columns, and relationship lines between them. Use |--|| for one-to-one, |--o{ for one-to-many, }o--o{ for many-to-many. Include column types in the diagram.

Define EVERY entity the app needs. Include join tables for many-to-many relationships. Include indexes for common query patterns. Constraint: Match the database type from the tech stack. All fields are required.`,
    7:`You are a product engineer. Design every screen, API endpoint, and permission boundary for this project.

Data Model:
${JSON.stringify(inputs.stage_6_data_model||{},null,2)}

Tech Stack:
${JSON.stringify(inputs.stage_5_tech_stack||{},null,2)}

Scope & Assumptions:
${JSON.stringify(inputs.stage_4_scope||{},null,2)}

Modules:
${JSON.stringify((inputs.stage_3_modules||{}).modules||[],null,2)}

CRITICAL — Determine the access model from the Scope & Assumptions and Modules above:
- If the project is a single-user MVP or solo freelancer tool (check for keywords like "solo", "single user", "personal", "my own", "single-user"), the roles_and_permissions array MUST contain exactly ONE role: role "Owner" with full permissions and a note saying "Single-user MVP — no multi-user roles required." Do NOT invent Admin, Viewer, Editor, or any other roles.
- Only if the scope explicitly describes multiple user types should you define multiple roles. Reference the specific user types mentioned in the scope.

Return a JSON object with exactly these keys:
- screens — array of screen objects, each with:
  - name (string, e.g. "Dashboard", "User Profile", "Login")
  - description (string, what this screen does)
  - route (string, e.g. "/dashboard", "/profile/:id", "/login")
  - layout (single-column|two-column|dashboard|modal|list)
  - wireframe (string — a text/ASCII wireframe showing the layout. Use boxes, lines, and labels to show where each element goes.)
  - components — array of component objects, each with: type (header|form|table|card|chart|nav|button|list|modal|search|sidebar|footer), label (string), description (string), fields (array of {name, type: text|email|password|number|select|checkbox|textarea|date|file|toggle, required})
- api_endpoints — array of endpoint objects, each with: method (GET|POST|PUT|DELETE), path (string, e.g. /api/users), description (string), request_body (string describing body shape or empty), response (string describing response shape), auth_required (boolean)
- roles_and_permissions — array of role objects, each with: role (string), description (string), can_view (array of strings), can_create (array of strings), can_edit (array of strings), can_delete (array of strings), restrictions (array of strings), notes (string)
- permission_matrix_notes (string — notes on the overall permission model)
- user_flows — array of flow objects, each with: name (string, e.g. "User Registration"), description (string), steps (array of strings, each step describing a user action and system response)
- user_flow_diagram — a Mermaid flowchart (using \`\`\`mermaid syntax) showing the main user journeys through the app. Use subgraphs for each user flow. Label nodes with screen names and arrows with actions.

Design EVERY screen the app needs. Each screen MUST have a wireframe field with ASCII art showing the layout. Define ALL REST endpoints needed. Constraint: Match the data model entities. All fields are required.`,
    8:`You are a risk analyst. Generate a risk register for this build target.

Screens & APIs:
${JSON.stringify(inputs.stage_7_screens||{},null,2)}

Data Model:
${JSON.stringify(inputs.stage_6_data_model||{},null,2)}

Tech Stack:
${JSON.stringify(inputs.stage_5_tech_stack||{},null,2)}

Scope & Assumptions:
${JSON.stringify(inputs.stage_4_scope||{},null,2)}

Return a JSON object with exactly this key:
- risks — array of risk objects, each with: category (string: technical|ux|ai|budget|timeline|scope|security|data|integration|adoption), description (string), impact_level (string: low|medium|high), likelihood (string: low|medium|high), mitigation_strategy (string), owner (string: consultant|client|developer|shared)

Include all relevant categories. Aim for 8-12 risks covering technical, scope, security, data, integration, timeline, budget, and adoption. All fields are required in each risk object.`,
    9:`You are a project planner. Generate a phased execution plan for this project.

Risks:
${JSON.stringify((inputs.stage_8_risks||{}).risks||[],null,2)}

Screens & APIs:
${JSON.stringify(inputs.stage_7_screens||{},null,2)}

Data Model:
${JSON.stringify(inputs.stage_6_data_model||{},null,2)}

Modules:
${JSON.stringify((inputs.stage_3_modules||{}).modules||[],null,2)}

Return a JSON object with exactly this key:
- phases — array of phase objects, each with: phase_number (integer), deliverables (array of strings), acceptance_criteria (array of strings), technical_milestones (array of strings), testability_conditions (array of strings)

Sequence phases as: foundation/setup, data model/persistence, core workflow, screens/API implementation, LLM integration, import/export, testing, client review/handoff. Be specific about what gets built when. Aim for 3-5 phases. All fields are required in each phase object.`,
    10:`You are an implementation planner. Turn the execution plan and all prior discovery outputs into a coding-agent-usable backlog with epics, user stories, task dependencies, and a test plan.

Execution Plan:
${JSON.stringify(inputs.stage_9_execution||{},null,2)}

Risks:
${JSON.stringify((inputs.stage_8_risks||{}).risks||[],null,2)}

Screens & APIs:
${JSON.stringify(inputs.stage_7_screens||{},null,2)}

Data Model:
${JSON.stringify(inputs.stage_6_data_model||{},null,2)}

Tech Stack:
${JSON.stringify(inputs.stage_5_tech_stack||{},null,2)}

Scope & Assumptions:
${JSON.stringify(inputs.stage_4_scope||{},null,2)}

Modules:
${JSON.stringify((inputs.stage_3_modules||{}).modules||[],null,2)}

CRITICAL — You MUST create at least one epic covering EVERY module from Stage 3 above. List each module name and ensure it has a corresponding epic with user stories. Do not skip modules or combine unrelated modules into one epic. The backlog is incomplete if any in-scope module is missing coverage.

Return a JSON object with exactly these keys:
- epics — array of epic objects, each with: name (string), description (string), stories (array of story objects, each with: title (string), user_story (string in "As a [role], I want [feature] so that [benefit]" format), acceptance_criteria (array of strings), dependencies (array of strings), priority (one of "must", "should", "could"), estimated_effort (one of "small", "medium", "large"), implementation_notes (string))
- task_dependencies — array of objects, each with: task (string), depends_on (array of strings), reason (string)
- first_build_sequence — array of objects, each with: step_number (integer), task (string), expected_outcome (string), files_or_areas_likely_touched (array of strings)
- test_plan — object with keys: smoke_tests (array of strings), happy_path_tests (array of strings), edge_case_tests (array of strings), api_tests (array of strings), ui_tests (array of strings), data_validation_tests (array of strings), llm_failure_tests (array of strings), export_import_tests (array of strings), acceptance_test_checklist (array of strings)
- agent_instructions — array of objects, each with: instruction (string), rationale (string). These are guardrails for a coding agent (e.g. "do not refactor unrelated UI", "do not add new dependencies unless necessary").
- implementation_risks — array of objects, each with: risk (string), mitigation (string)

Be specific. Avoid vague tasks. Include at least 2 items in every array. Every story must have acceptance criteria and dependencies (even if empty array). The test_plan should have at least 2 items per test category. All fields are required.`
  };
  return p[stageId]||'';
}

function buildStructurerPrompt(draft,schema){
  return `You are a JSON structuring engine. Convert the following draft into valid JSON that exactly matches the provided schema.

SCHEMA (match this structure exactly):
${JSON.stringify(schema,null,2)}

DRAFT TO CONVERT:
${draft}

RULES:
1. Return ONLY valid JSON. No markdown fences, no commentary, no explanations.
2. Match the schema structure exactly. Same keys, same nesting.
3. Fill in sensible defaults for any missing fields based on the draft content.
4. If the draft contains useful information not in the schema, ignore it.
5. If the draft is empty or nonsensical, return the schema with empty/default values.
6. Arrays must contain the correct item types. Objects must have the correct keys.

OUTPUT: Valid JSON only.`;
}

// ==================== LLM CALLER ====================
async function callLLM(providerId,messages,options={}){
  const settings=await db.getSetting('providers')||DEFAULT_PROVIDERS;
  const provider=settings[providerId];
  if(!provider)throw new Error('Unknown provider: '+providerId);
  const url=provider.base_url+'/chat/completions';
  const body={model:options.model||provider.model,messages,temperature:options.temperature??provider.defaults.temperature,max_tokens:options.max_tokens??provider.defaults.max_tokens};
  if(options.response_format==='json')body.response_format={type:'json_object'};
  const startTime=performance.now();
  const headers={'Content-Type':'application/json',...(provider.api_key?{'Authorization':'Bearer '+provider.api_key}:{})};
  let res=await fetch(url,{method:'POST',headers,body:JSON.stringify(body)});
  if(!res.ok&&body.response_format){
    const err=await res.text();
    if(res.status===400&&err.includes('response_format')){
      body.response_format={type:'text'};
      res=await fetch(url,{method:'POST',headers,body:JSON.stringify(body)});
    }else{
      throw new Error(`LLM error (${res.status}): ${err}`);
    }
  }
  const latency=Math.round(performance.now()-startTime);
  if(!res.ok){const err=await res.text();throw new Error(`LLM error (${res.status}): ${err}`)}
  const data=await res.json();
  const text=data.choices?.[0]?.message?.content||'';
  return{text,latency_ms:latency,provider_id:providerId,model:body.model,ok:true,error:null};
}

// ==================== JSON UTILS ====================
function normalizeOutput(raw){
  let text=raw;
  text=text.replace(/^```json\s*/,'').replace(/\s*```$/,'');
  text=text.replace(/^```\s*/,'').replace(/\s*```$/,'');
  text=text.trim();
  const objStart=text.indexOf('{');
  if(objStart!==-1){
    let depth=0;let inStr=false;let escape=false;
    for(let i=objStart;i<text.length;i++){
      const c=text[i];
      if(escape){escape=false;continue;}
      if(c==='\\'){escape=true;continue;}
      if(c==='"'){inStr=!inStr;continue;}
      if(inStr)continue;
      if(c==='{')depth++;
      else if(c==='}'){depth--;if(depth===0){text=text.substring(objStart,i+1);break;}}}
  }else{
    const arrMatch=text.match(/(\[[\s\S]*\])/);
    if(arrMatch)text=arrMatch[1];
  }
  return text;
}
function safeParseJSON(text){try{return JSON.parse(text)}catch(e){return null}}
function validateAgainstSchema(obj,schema){
  if(obj===null||typeof obj!=='object')return false;
  const schemaKeys=Object.keys(schema);
  for(const key of schemaKeys)if(!(key in obj))return false;
  for(const key of schemaKeys){
    const sVal=schema[key],oVal=obj[key];
    if(Array.isArray(sVal)){
      if(!Array.isArray(oVal))return false;
      if(sVal.length>0&&typeof sVal[0]==='object'){
        for(const item of oVal){if(!validateAgainstSchema(item,sVal[0]))return false;}
      }
    }else if(typeof sVal==='object'&&sVal!==null){
      if(typeof oVal!=='object'||oVal===null||Array.isArray(oVal))return false;
      if(Object.keys(sVal).length>0&&!validateAgainstSchema(oVal,sVal))return false;
    }
  }
  return true;
}

// ==================== STAGE RUNNER ====================
async function runStage(project,stageId,providerId='remote_openai',structurerId=''){
  const stageDef=STAGE_DEFS.find(s=>s.id===stageId);
  const inputs={};
  for(const key of stageDef.input_keys){
    if(key==='raw_message')inputs[key]=project.raw_message;
    else if(key==='live_notes')inputs[key]=project.live_notes||'';
    else if(key==='phone_notes')inputs[key]=project.phone_notes;
    else if(key.startsWith('stage_')){
      const stageNum=parseInt(key.split('_')[1]);
      const stageOut=project.stage_outputs[`stage_${stageNum}`];
      inputs[key]=stageOut?.current?.output_json||{};
    }
  }
  const prompt=buildPrompt(stageId,inputs);
  const systemMsg=`You are ${stageDef.role}. Respond with structured JSON.`;
  if(window._crucibleDebug){window._crucibleDebugLog=window._crucibleDebugLog||[];window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'prompt',data:{system:systemMsg,user:prompt}});}

  // attempt 1: normal call
  let draftRes=await callLLM(providerId,[{role:'system',content:systemMsg},{role:'user',content:prompt}],{response_format:'json'});
  if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'llm_response',data:{attempt:1,raw:draftRes.text,model:draftRes.model,latency_ms:draftRes.latency_ms,provider:providerId}});}
  let output=normalizeOutput(draftRes.text);
  let parsed=safeParseJSON(output);
  let isValid=parsed&&validateAgainstSchema(parsed,stageDef.output_schema);
  if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'validation',data:{attempt:1,valid:isValid,parsed:parsed?Object.keys(parsed):null,normalized_output_preview:output.slice(0,500)}});}

  // attempt 2: retry with schema in prompt (same provider)
  if(!isValid){
    const retryPrompt=`Your previous output did not match the required schema. Here is what you returned:\n\n${output.slice(0,2000)}\n\nRequired schema:\n${JSON.stringify(stageDef.output_schema,null,2)}\n\nPlease fix your response to match the schema EXACTLY. Return ONLY valid JSON. No markdown, no commentary.`;
    if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'retry_prompt',data:{system:systemMsg,user:retryPrompt}});}
    const retryRes=await callLLM(providerId,[{role:'system',content:systemMsg},{role:'user',content:retryPrompt}],{response_format:'json'});
    if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'llm_response',data:{attempt:2,raw:retryRes.text,model:retryRes.model,latency_ms:retryRes.latency_ms,provider:providerId}});}
    output=normalizeOutput(retryRes.text);
    parsed=safeParseJSON(output);
    isValid=parsed&&validateAgainstSchema(parsed,stageDef.output_schema);
    if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'validation',data:{attempt:2,valid:isValid,parsed:parsed?Object.keys(parsed):null,normalized_output_preview:output.slice(0,500)}});}
    draftRes=retryRes;
  }

  // attempt 3: structurer fallback (different provider if configured)
  let structurerUsed=false;
  if(!isValid&&structurerId){
    structurerUsed=true;
    if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'structurer_request',data:{draft:output.slice(0,1000),schema:stageDef.output_schema}});}
    const structRes=await callLLM(structurerId,[{role:'system',content:'You are a JSON structuring engine. Return only valid JSON.'},{role:'user',content:buildStructurerPrompt(output,stageDef.output_schema)}],{temperature:0});
    if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'structurer_response',data:{raw:structRes.text,model:structRes.model,latency_ms:structRes.latency_ms}});}
    output=normalizeOutput(structRes.text);
    parsed=safeParseJSON(output);
    isValid=parsed&&validateAgainstSchema(parsed,stageDef.output_schema);
  }

  const finalValid=parsed&&validateAgainstSchema(parsed,stageDef.output_schema);
  if(window._crucibleDebug){window._crucibleDebugLog.push({ts:new Date().toISOString(),stage:stageId,event:'final_result',data:{valid:finalValid,status:finalValid?'draft':'failed',output_keys:parsed?Object.keys(parsed):null,structurer_used:structurerUsed}});}
  const now=new Date().toISOString();
  const stageOutput={stage_id:stageId,status:finalValid?'draft':'failed',current:{output_json:finalValid?parsed:{error:'Structuring failed',raw:draftRes.text},input_bundle_hash:await hashString(JSON.stringify(inputs)),model_provider:providerId,model_name:draftRes.model,prompt_version:'1.2',latency_ms:draftRes.latency_ms,structurer_used:structurerUsed,created_at:now},history:[],human_edits:[],stage_notes:'',time_to_accept_seconds:null};
  const existing=project.stage_outputs[`stage_${stageId}`];
  if(existing&&existing.current){
    stageOutput.history=[...(existing.history||[]),{timestamp:existing.current.created_at||now,json:existing.current.output_json,model_provider:existing.current.model_provider,model_name:existing.current.model_name}];
  }
  return stageOutput;
}
async function hashString(str){const buf=new TextEncoder().encode(str);const hash=await crypto.subtle.digest('SHA-256',buf);return Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,16)}

// ==================== CASCADE ====================
function invalidateDownstream(project,modifiedStageId){
  for(let i=modifiedStageId+1;i<=10;i++){
    const key=`stage_${i}`;
    if(project.stage_outputs[key]&&project.stage_outputs[key].status==='approved')project.stage_outputs[key].status='stale';
  }
}

// ==================== EXPORT ====================
function generateMarkdownExport(project,mode='client',options={}){
  const isEng=mode==='engineering';
  const opts={includeExec:true,includeStages:true,includeNotes:true,includeJson:true,includeMetadata:true,...options};
  let md=`# ${project.title||'Untitled Project'}\n\n`;
  md+=`**Client:** ${project.client_name||'N/A'}  \n`;
  md+=`**Date:** ${new Date(project.metadata.created_at).toLocaleDateString()}  \n`;
  md+=`**Version:** ${project.metadata.version}  \n\n`;
  md+=`---\n\n`;
  if(!isEng&&opts.includeExec){
    md+=`## Executive Summary\n\n`;
    const intent=project.stage_outputs.stage_2?.current?.output_json;
    if(intent){md+=`**Product Intention:** ${intent.product_intention||'N/A'}  \n`;md+=`**Target User:** ${intent.target_user||'N/A'}  \n`;md+=`**Core Problem:** ${intent.core_problem_statement||'N/A'}  \n\n`;}
    md+=`---\n\n`;
  }
  if(!opts.includeStages)return md;
  for(let i=1;i<=10;i++){
    const stage=project.stage_outputs[`stage_${i}`];
    const def=STAGE_DEFS[i-1];
    if(!stage||!stage.current?.output_json)continue;
    md+=`## Stage ${i}: ${def.name}\n\n`;
    md+=`*Role: ${def.role}*  \n`;
    md+=`*Status: ${stage.status}*  \n\n`;
    if(isEng){
      if(opts.includeJson)md+='```json\n'+JSON.stringify(stage.current.output_json,null,2)+'\n```\n\n';
      if(opts.includeMetadata&&stage.current){
        md+=`**Model:** ${stage.current.model_provider||'N/A'} / ${stage.current.model_name||'N/A'}  \n`;
        md+=`**Latency:** ${stage.current.latency_ms||'N/A'}ms  \n`;
        md+=`**Prompt Version:** ${stage.current.prompt_version||'N/A'}  \n\n`;
      }
    }
    else{md+=formatStageForClient(stage.current.output_json,i)+'\n\n';}
    if(opts.includeNotes&&stage.stage_notes)md+=`**Notes:** ${stage.stage_notes}  \n\n`;
    md+=`---\n\n`;
  }
  return md;
}

function generateDiscoveryBrief(project){
  const stage1=project.stage_outputs.stage_1?.current?.output_json||{};
  const stage2=project.stage_outputs.stage_2?.current?.output_json||{};
  const stage3=project.stage_outputs.stage_3?.current?.output_json||{};
  const stage4=project.stage_outputs.stage_4?.current?.output_json||{};
  const stage8=project.stage_outputs.stage_8?.current?.output_json||{};
  const stage9=project.stage_outputs.stage_9?.current?.output_json||{};
  const assumptions=[...(stage1.business_model_assumptions||[])];
  if(stage2.constraints){
    for(const[k,v]of Object.entries(stage2.constraints))if(v)assumptions.push(`${k}: ${v}`);
  }
  if(stage4.key_assumptions?.length){
    for(const a of stage4.key_assumptions)assumptions.push(`${a.assumption} [${a.confidence}]`);
  }
  const modules=(stage3.modules||[]).filter(m=>m.in_scope!==false);
  const risks=(stage8.risks||[]).slice(0,5);
  const questions=[...(stage1.questions_to_ask_next||[]),...(stage2.questions_to_ask_next||[])].filter(q=>typeof q==='string'&&q.trim());
  const uniqueQuestions=[...new Set(questions.map(q=>q.trim()))];
  const clientDecisions=(stage4.client_decisions_required||[]).slice(0,5);
  const excluded=(stage4.excluded_scope||[]).slice(0,5);
  const phases=(stage9.phases||[]).slice(0,3);
  let md=`# Discovery Brief: ${project.title||'Untitled Project'}\n\n`;
  md+=`**Client:** ${project.client_name||'N/A'}  \n`;
  md+=`**Date:** ${new Date().toLocaleDateString()}  \n\n`;
  md+=`## Project Intention\n\n${stage2.product_intention||'To be clarified.'}\n\n`;
  md+=`## Core Problem\n\n${stage2.core_problem_statement||'To be clarified.'}\n\n`;
  md+=`## Target User\n\n${stage2.target_user||'To be clarified.'}\n\n`;
  md+=`## Current Understanding\n\n${stage2.client_safe_summary||stage2.product_intention||'The current understanding should be confirmed with the client.'}\n\n`;
  md+=`## Confirmed Scope\n\n${stage4.confirmed_scope?.length?stage4.confirmed_scope.map(s=>`- ${s.item} (${s.source})`).join('\n'):'- Scope should be confirmed with the client.'}\n\n`;
  md+=`## Exclusions\n\n${excluded.length?excluded.map(e=>`- ${e.item} (defer: ${e.defer_until})`).join('\n'):'- No exclusions defined yet.'}\n\n`;
  md+=`## Key Assumptions\n\n${assumptions.length?assumptions.map(a=>`- ${a}`).join('\n'):'- Assumptions should be confirmed before scope is finalized.'}\n\n`;
  md+=`## Client Decisions Required\n\n${clientDecisions.length?clientDecisions.map(d=>`- **${d.decision}** — ${d.why_it_matters}`).join('\n'):'- No pending client decisions.'}\n\n`;
  md+=`## MVP Direction\n\n${modules.length?modules.map(m=>`- **${m.name||'Module'}**${m.responsibilities?.length?`: ${m.responsibilities.join(', ')}`:''}`).join('\n'):'- MVP direction should be defined after intent and constraints are confirmed.'}\n\n`;
  md+=`## Primary Risks\n\n${risks.length?risks.map(r=>`- **${r.category||'risk'}**: ${r.description||'Risk to clarify.'}${r.impact_level?` (Impact: ${r.impact_level})`:''}`).join('\n'):'- Primary risks have not been generated yet.'}\n\n`;
  md+=`## Execution Highlights\n\n${phases.length?phases.map(p=>`- **Phase ${p.phase_number}:** ${(p.deliverables||[]).join(', ')}`).join('\n'):'- Execution plan not yet generated.'}\n\n`;
  md+=`## Questions to Resolve\n\n${uniqueQuestions.length?uniqueQuestions.map(q=>`- ${q}`).join('\n'):'- Confirm the remaining scope, budget, data, and workflow questions with the client.'}\n\n`;
  md+=`## Suggested Next Step\n\nSchedule a focused follow-up to confirm assumptions, resolve open questions, and agree on the smallest prototype or MVP definition worth estimating.\n`;
  return md;
}

function formatStageForClient(json,stageId){
  if(!json)return'';
  const BQ=String.fromCharCode(96);
  if(stageId===1){let s='';if(json.stated_goals?.length)s+=`**Stated Goals:** ${json.stated_goals.join('; ')}  \n`;if(json.implied_goals?.length)s+=`**Implied Goals:** ${json.implied_goals.join('; ')}  \n`;if(json.perceived_vs_actual_need){s+=`**What they think they want:** ${json.perceived_vs_actual_need.they_think}  \n`;s+=`**What they actually need:** ${json.perceived_vs_actual_need.they_need}  \n`;}return s;}
  if(stageId===2){let s2='';if(json.product_intention)s2+=`**Intention:** ${json.product_intention}  \n`;if(json.target_user)s2+=`**Target User:** ${json.target_user}  \n`;if(json.core_problem_statement)s2+=`**Problem:** ${json.core_problem_statement}  \n`;if(json.constraints){s2+=`**Constraints:**  \n`;for(const[k,v]of Object.entries(json.constraints))s2+=`- ${k}: ${v}  \n`;}return s2;}
  if(stageId===3){let s3='';if(json.modules?.length){s3+=`**Modules:**  \n`;for(const m of json.modules){s3+=`- **${m.name}** (${m.in_scope?'In Scope':'Out of Scope'})  \n`;if(m.responsibilities?.length)s3+=`  - Responsibilities: ${m.responsibilities.join(', ')}  \n`;}}if(json.out_of_scope?.length)s3+=`**Out of Scope:** ${json.out_of_scope.join('; ')}  \n`;return s3;}
  if(stageId===4){let s='';if(json.confirmed_scope?.length){s+=`**Confirmed Scope:**  \n`;for(const c of json.confirmed_scope)s+=`- ${c.item} (${c.source}) — ${c.rationale}  \n`;}if(json.excluded_scope?.length){s+=`**Excluded Scope:**  \n`;for(const e of json.excluded_scope)s+=`- ${e.item} (defer: ${e.defer_until}) — ${e.rationale}  \n`;}if(json.key_assumptions?.length){s+=`**Key Assumptions:**  \n`;for(const a of json.key_assumptions)s+=`- ${a.assumption} [${a.confidence}] — impact if wrong: ${a.impact_if_wrong}  \n`;}if(json.client_decisions_required?.length){s+=`**Client Decisions Required:**  \n`;for(const d of json.client_decisions_required)s+=`- ${d.decision} — ${d.why_it_matters}  \n`;}if(json.estimate_sensitivity?.length){s+=`**Estimate Sensitivity:**  \n`;for(const ef of json.estimate_sensitivity)s+=`- ${ef.factor}: ${ef.effect_on_cost_or_timeline}  \n`;}if(json.client_safe_scope_summary)s+=`**Scope Summary (client-safe):** ${json.client_safe_scope_summary}  \n`;return s;}
  if(stageId===5){let s4='';if(json.frontend)s4+=`**Frontend:** ${json.frontend.framework} (${json.frontend.language}) + ${json.frontend.ui_library} — ${json.frontend.rationale}  \n`;if(json.backend)s4+=`**Backend:** ${json.backend.framework} (${json.backend.language}) — ${json.backend.architecture_style} — ${json.backend.rationale}  \n`;if(json.database)s4+=`**Database:** ${json.database.name} (${json.database.type}) — ${json.database.rationale}  \n`;if(json.infrastructure)s4+=`**Infrastructure:** ${json.infrastructure.hosting} | CI/CD: ${json.infrastructure.ci_cd}  \n`;if(json.llm_layer)s4+=`**LLM:** ${json.llm_layer.provider} — ${json.llm_layer.model_strategy}  \n`;if(json.architecture_diagram)s4+=`\n**Architecture Diagram:**  \n`+json.architecture_diagram+`\n\n`;return s4;}
  if(stageId===6){let s5='';if(json.entities?.length){s5+=`**Entities:**  \n`;for(const e of json.entities){s5+=`- **${e.name}** (${e.table_name}) — ${e.description}  \n`;if(e.attributes?.length){s5+=`  Attributes: ${e.attributes.map(a=>`${a.name}:${a.type}${a.primary_key?' [PK]':''}${a.foreign_key?' [FK→'+a.foreign_key+']':''}${a.required?' *':''}`).join(', ')}  \n`;}}}if(json.enums?.length){s5+=`**Enums:**  \n`;for(const en of json.enums)s5+=`- ${en.name}: ${en.values.join(', ')} — ${en.description}  \n`;}if(json.indexes?.length){s5+=`**Indexes:**  \n`;for(const idx of json.indexes)s5+=`- ${idx.table}(${idx.columns.join(', ')})${idx.unique?' UNIQUE':''} — ${idx.description}  \n`;}if(json.er_diagram)s5+=`\n**ER Diagram:**  \n`+json.er_diagram+`\n\n`;return s5;}
  if(stageId===7){let s6='';if(json.screens?.length){s6+='**Screens:**  \n';for(const sc of json.screens){s6+=`- **${sc.name}** (${sc.route}) — ${sc.layout}  \n`;s6+=`  ${sc.description}  \n`;if(sc.wireframe)s6+=BQ+BQ+BQ+'\n'+sc.wireframe+'\n'+BQ+BQ+BQ+'  \n';}}if(json.api_endpoints?.length){s6+='**API Endpoints:**  \n';for(const ep of json.api_endpoints)s6+=`- ${BQ}${ep.method} ${ep.path}${BQ} — ${ep.description}${ep.auth_required?' [Auth]':''}  \n`;}if(json.roles_and_permissions?.length){s6+='**Roles & Permissions:**  \n';for(const rp of json.roles_and_permissions){s6+=`- **${rp.role}**: ${rp.description}  \n`;if(rp.can_view?.length)s6+=`  - View: ${rp.can_view.join(', ')}  \n`;if(rp.can_create?.length)s6+=`  - Create: ${rp.can_create.join(', ')}  \n`;if(rp.can_edit?.length)s6+=`  - Edit: ${rp.can_edit.join(', ')}  \n`;if(rp.can_delete?.length)s6+=`  - Delete: ${rp.can_delete.join(', ')}  \n`;}}if(json.permission_matrix_notes)s6+=`**Permission Notes:** ${json.permission_matrix_notes}  \n`;if(json.user_flows?.length){s6+='**User Flows:**  \n';for(const f of json.user_flows){s6+=`- **${f.name}**: ${f.steps.join(' → ')}  \n`;}}if(json.user_flow_diagram)s6+='\n**User Flow Diagram:**  \n'+json.user_flow_diagram+'\n\n';return s6;}
  if(stageId===8){let s7='';if(json.risks?.length){for(const r of json.risks){s7+=`- **${r.category.toUpperCase()}** — ${r.description} (Impact: ${r.impact_level}, Likelihood: ${r.likelihood||'N/A'})  \n`;s7+=`  - Mitigation: ${r.mitigation_strategy}  \n`;if(r.owner)s7+=`  - Owner: ${r.owner}  \n`;}}return s7;}
  if(stageId===9){let s8='';if(json.phases?.length){for(const p of json.phases){s8+=`**Phase ${p.phase_number}:**  \n`;if(p.deliverables?.length)s8+=`- Deliverables: ${p.deliverables.join(', ')}  \n`;if(p.acceptance_criteria?.length)s8+=`- Acceptance: ${p.acceptance_criteria.join(', ')}  \n`;if(p.technical_milestones?.length)s8+=`- Milestones: ${p.technical_milestones.join(', ')}  \n`;}}return s8;}
  if(stageId===10){let s9='';if(json.epics?.length){for(const e of json.epics){s9+=`**Epic: ${e.name}** — ${e.description}  \n`;if(e.stories?.length){for(const st of e.stories)s9+=`  - ${st.title} [${st.priority}] (${st.estimated_effort}) — ${st.user_story}  \n`;}};}if(json.first_build_sequence?.length){s9+=`**First Build Sequence:**  \n`;for(const step of json.first_build_sequence)s9+=`  ${step.step_number}. ${step.task} — ${step.expected_outcome}  \n`;}if(json.test_plan){const tp=json.test_plan;const cats=[['Smoke',tp.smoke_tests],['Happy Path',tp.happy_path_tests],['Edge Cases',tp.edge_case_tests],['API',tp.api_tests],['UI',tp.ui_tests],['Data Validation',tp.data_validation_tests],['LLM Failure',tp.llm_failure_tests],['Export/Import',tp.export_import_tests]];s9+=`**Test Plan:**  \n`;for(const[c,t]of cats)if(t?.length)s9+=`  - ${c}: ${t.length} tests  \n`;}return s9;}
  return JSON.stringify(json,null,2);
}

// ==================== STATE ====================
let currentProject=null;
let currentScreen='projects';
let currentStageId=null;
let isRunning=false;
function $(sel){return document.querySelector(sel)}
function $$(sel){return document.querySelectorAll(sel)}
function showToast(message,type='info'){const toast=document.createElement('div');toast.className=`toast toast-${type}`;toast.textContent=message;document.body.appendChild(toast);setTimeout(()=>toast.remove(),3000)}
function generateId(){return'proj_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,8)}
function escapeHtml(text){if(!text)return'';return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

function renderMarkdown(md){
  if(!md)return'';
  let html=md
    .replace(/^```(\w*)\n([\s\S]*?)^```/gm,(_,$lang,$code)=>`<pre><code>${escapeHtml($code.trim())}</code></pre>`)
    .replace(/^---$/gm,'<hr>')
    .replace(/^### (.+)$/gm,'<h3>$1</h3>')
    .replace(/^## (.+)$/gm,'<h2>$1</h2>')
    .replace(/^# (.+)$/gm,'<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/`([^`]+)`/g,'<code>$1</code>');
  const lines=html.split('\n');
  let result='';let inList=false;
  for(const line of lines){
    const trimmed=line.trim();
    if(trimmed.startsWith('- ')){
      if(!inList){result+='<ul>';inList=true;}
      result+=`<li>${trimmed.slice(2)}</li>`;
    }else{
      if(inList){result+='</ul>';inList=false;}
      if(trimmed===''){result+='\n';}
      else if(!trimmed.startsWith('<')){result+=`<p>${trimmed}</p>`;}
      else{result+=line+'\n';}
    }
  }
  if(inList)result+='</ul>';
  return result;
}

function renderDocumentPreview(title,markdownContent){
  const existing=$('#document-preview-modal');
  if(existing)existing.remove();
  const rendered=renderMarkdown(markdownContent);
  const modal=document.createElement('div');
  modal.id='document-preview-modal';
  modal.className='preview-modal';
  modal.innerHTML=`<div class="preview-backdrop"></div><div class="preview-container"><div class="preview-header"><h3 class="text-sm font-semibold text-slate-300">${escapeHtml(title)}</h3><div class="flex items-center gap-2"><button id="preview-download-btn" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-700 text-slate-300 hover:text-white hover:bg-slate-600 transition-colors flex items-center gap-1.5"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>Download</button><button id="preview-close-btn" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button></div></div><div class="preview-body"><div class="preview-document">${rendered}</div></div></div>`;
  document.body.appendChild(modal);
  requestAnimationFrame(()=>modal.classList.add('open'));
  const close=()=>{modal.classList.remove('open');setTimeout(()=>modal.remove(),200);};
  $('#preview-close-btn')?.addEventListener('click',close);
  $('.preview-backdrop')?.addEventListener('click',close);
  document.addEventListener('keydown',function handler(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',handler);}});
}
async function copyPlainText(text){
  if(navigator.clipboard&&window.isSecureContext){
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta=document.createElement('textarea');
  ta.value=text;
  ta.setAttribute('readonly','');
  ta.style.position='fixed';
  ta.style.left='-9999px';
  document.body.appendChild(ta);
  ta.select();
  const ok=document.execCommand('copy');
  document.body.removeChild(ta);
  if(!ok)throw new Error('Copy failed');
}
function createEmptyProject(){
  const now=new Date().toISOString();
  const emptyStage={stage_id:0,status:'empty',current:null,history:[],human_edits:[],stage_notes:'',time_to_accept_seconds:null};
  return{project_id:generateId(),title:'',client_name:'',raw_message:'',live_notes:'',phone_notes:'',template_id:'default',stage_outputs:{stage_1:{...emptyStage,stage_id:1},stage_2:{...emptyStage,stage_id:2},stage_3:{...emptyStage,stage_id:3},stage_4:{...emptyStage,stage_id:4},stage_5:{...emptyStage,stage_id:5},stage_6:{...emptyStage,stage_id:6},stage_7:{...emptyStage,stage_id:7},stage_8:{...emptyStage,stage_id:8},stage_9:{...emptyStage,stage_id:9},stage_10:{...emptyStage,stage_id:10}},exports:{primer:'',brief:'',engineering:''},notes:[],metadata:{created_at:now,updated_at:now,version:'1.2'}};
}

function refreshExports(project){
  project.exports=project.exports||{};
  project.exports.primer=generateMarkdownExport(project,'client',{includeExec:true,includeStages:true,includeNotes:false});
  project.exports.brief=generateDiscoveryBrief(project);
  project.exports.engineering=generateMarkdownExport(project,'engineering',{includeJson:true,includeMetadata:true});
}

// ==================== RENDERING ====================
function renderApp(){
  const app=$('#app');
  app.innerHTML=`<div class="min-h-screen flex flex-col">${renderHeader()}<main class="flex-1 flex overflow-hidden">${renderCurrentScreen()}</main></div>`;
  attachListeners();
  if(currentScreen==='projects')loadProjectsList();
  if(currentScreen==='deliverables')injectDiscoveryBriefCard();
  if(currentScreen==='settings'){renderProvidersList();renderRoutingSettings();}
}

function renderHeader(){
  return `<header class="glass-panel border-b border-slate-800 z-50 no-print"><div class="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between"><div class="flex items-center gap-3"><div class="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/></svg></div><div><h1 class="text-lg font-semibold text-white tracking-tight">Crucible</h1><p class="text-xs text-slate-500">Discovery Pipeline v1.2</p></div></div><nav class="flex items-center gap-1"><button data-screen="projects" class="nav-btn px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${currentScreen==='projects'?'bg-slate-800 text-white':'text-slate-400 hover:text-white hover:bg-slate-800/50'}">Projects</button>${currentProject?`<button data-screen="project-setup" class="nav-btn px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${currentScreen==='project-setup'?'bg-slate-800 text-white':'text-slate-400 hover:text-white hover:bg-slate-800/50'}">Setup</button><button data-screen="stage-runner" class="nav-btn px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${currentScreen==='stage-runner'?'bg-slate-800 text-white':'text-slate-400 hover:text-white hover:bg-slate-800/50'}">Pipeline</button><button data-screen="deliverables" class="nav-btn px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${currentScreen==='deliverables'?'bg-slate-800 text-white':'text-slate-400 hover:text-white hover:bg-slate-800/50'}">Deliverables</button>`:''}<button data-screen="settings" class="nav-btn px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${currentScreen==='settings'?'bg-slate-800 text-white':'text-slate-400 hover:text-white hover:bg-slate-800/50'}"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg></button></nav></div></header>`;
}

function renderCurrentScreen(){
  if(currentScreen==='projects')return renderProjectsScreen();
  if(currentScreen==='project-setup')return renderProjectSetupScreen();
  if(currentScreen==='stage-runner')return renderStageRunnerScreen();
  if(currentScreen==='deliverables')return renderDeliverablesScreen();
  if(currentScreen==='settings')return renderSettingsScreen();
  return '';
}

function renderProjectsScreen(){
  return `<div class="w-full max-w-4xl mx-auto p-6 fade-in"><div class="flex items-center justify-between mb-8"><div><h2 class="text-2xl font-bold text-white">Projects</h2><p class="text-slate-400 mt-1">Your discovery pipelines</p></div><div class="flex items-center gap-2"><input type="file" id="import-json-file" accept=".json,application/json" class="hidden"><button id="btn-import-json" class="px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v12m0 0l-3-3m3 3l3-3M4 20h16"/></svg>Import JSON</button><button id="btn-new-project" class="btn-primary px-5 py-2.5 rounded-lg text-sm font-semibold text-white flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>New Project</button></div></div><div id="projects-list" class="space-y-3"><div class="text-center py-12 text-slate-500"><svg class="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg><p>Loading projects...</p></div></div></div>`;
}

async function loadProjectsList(){
  const list=$('#projects-list');
  if(!list)return;
  try{
    const projects=await db.getAllProjects();
    projects.sort((a,b)=>new Date(b.metadata.updated_at)-new Date(a.metadata.updated_at));
    if(projects.length===0){
      list.innerHTML=`<div class="text-center py-16"><div class="w-16 h-16 rounded-2xl bg-slate-800/50 flex items-center justify-center mx-auto mb-4"><svg class="w-8 h-8 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg></div><h3 class="text-lg font-medium text-slate-300 mb-1">No projects yet</h3><p class="text-sm text-slate-500 mb-4">Create your first discovery pipeline</p><button id="btn-new-project-empty" class="btn-primary px-4 py-2 rounded-lg text-sm font-medium text-white">Create Project</button></div>`;
      $('#btn-new-project-empty')?.addEventListener('click',()=>{currentProject=createEmptyProject();currentScreen='project-setup';renderApp();});
      return;
    }
    list.innerHTML=projects.map(p=>{
      const stagesDone=Object.values(p.stage_outputs).filter(s=>s.status==='approved').length;
      const progress=Math.round((stagesDone/STAGE_DEFS.length)*100);
      const lastUpdated=new Date(p.metadata.updated_at).toLocaleDateString();
      return `<div class="project-card group bg-slate-900/60 border border-slate-800 rounded-xl p-5 hover:border-slate-600 transition-all cursor-pointer" data-project-id="${p.project_id}"><div class="flex items-start justify-between"><div class="flex-1 min-w-0"><h3 class="text-lg font-semibold text-white group-hover:text-emerald-400 transition-colors truncate">${escapeHtml(p.title||'Untitled Project')}</h3><p class="text-sm text-slate-400 mt-0.5">${escapeHtml(p.client_name||'No client name')}</p><div class="flex items-center gap-3 mt-3"><span class="badge badge-ghost">${stagesDone}/${STAGE_DEFS.length} stages</span><span class="text-xs text-slate-500">Updated ${lastUpdated}</span></div><div class="mt-3 h-1.5 bg-slate-800 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all" style="width:${progress}%"></div></div></div><button class="delete-project-btn opacity-0 group-hover:opacity-100 p-2 text-slate-500 hover:text-red-400 transition-all" data-project-id="${p.project_id}" title="Delete project"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button></div></div>`;
    }).join('');
    $$('.project-card').forEach(card=>{card.addEventListener('click',(e)=>{if(e.target.closest('.delete-project-btn'))return;const id=card.dataset.projectId;db.getProject(id).then(p=>{const emptyStage={stage_id:0,status:'empty',current:null,history:[],human_edits:[],stage_notes:'',time_to_accept_seconds:null};for(let i=1;i<=10;i++){if(!p.stage_outputs[`stage_${i}`])p.stage_outputs[`stage_${i}`]={...emptyStage,stage_id:i};}currentProject=p;currentScreen='stage-runner';currentStageId=1;renderApp();});});});
    $$('.delete-project-btn').forEach(btn=>{btn.addEventListener('click',async(e)=>{e.stopPropagation();const id=btn.dataset.projectId;if(confirm('Delete this project? This cannot be undone.')){await db.deleteProject(id);loadProjectsList();showToast('Project deleted','info');}});});
  }catch(err){list.innerHTML=`<div class="text-center py-12 text-red-400">Error loading projects: ${err.message}</div>`;}
}

function validateImportedProject(project){
  return project&&typeof project==='object'&&project.project_id&&project.metadata&&project.stage_outputs;
}

function readFileAsText(file){
  return new Promise((res,rej)=>{
    const reader=new FileReader();
    reader.onload=()=>res(reader.result);
    reader.onerror=()=>rej(reader.error||new Error('Could not read file'));
    reader.readAsText(file);
  });
}

async function importProjectFile(file){
  try{
    const text=await readFileAsText(file);
    const project=JSON.parse(text);
    if(!validateImportedProject(project))throw new Error('Invalid project JSON bundle');
    const existing=await db.getProject(project.project_id);
    if(existing){
      if(!confirm('A project with this ID already exists. Import as a copy?'))return;
      const now=new Date().toISOString();
      project.project_id=generateId();
      project.title=(project.title||'Untitled Project')+' (Imported Copy)';
      project.metadata={...project.metadata,created_at:now,updated_at:now};
    }
    if(!project.metadata.created_at)project.metadata.created_at=new Date().toISOString();
    await db.saveProject(project);
    showToast('Project imported','success');
    loadProjectsList();
  }catch(err){showToast('Import failed: '+err.message,'error');}
}

function renderProjectSetupScreen(){
  const p=currentProject;
  return `<div class="w-full max-w-3xl mx-auto p-6 fade-in"><div class="mb-6"><h2 class="text-2xl font-bold text-white">Project Setup</h2><p class="text-slate-400 mt-1">Capture the raw client brief and your call notes</p></div><div class="space-y-6"><div class="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label class="block text-sm font-medium text-slate-300 mb-2">Project Title</label><input type="text" id="setup-title" value="${escapeHtml(p.title||'')}" placeholder="e.g., Solar System Poster Generator" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-colors"></div><div><label class="block text-sm font-medium text-slate-300 mb-2">Client Name</label><input type="text" id="setup-client" value="${escapeHtml(p.client_name||'')}" placeholder="e.g., Acme Corp" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-colors"></div></div><div><label class="block text-sm font-medium text-slate-300 mb-2">Raw Client Message <span class="text-slate-500 font-normal">— Paste the client's brief exactly as received</span></label><textarea id="setup-raw" rows="8" placeholder="I want to create a system that lets my users create a visual representation of the solar system at any point in time and print it as a poster..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-colors resize-y font-mono text-sm leading-relaxed">${escapeHtml(p.raw_message||'')}</textarea></div><div><label class="block text-sm font-medium text-slate-300 mb-2">Live Discovery Notes <span class="text-slate-500 font-normal">— Messy notes captured while speaking with the client</span></label><textarea id="setup-live-notes" rows="6" placeholder="Budget concern mentioned. Client may not understand API costs. Asked about ownership/export. Main pain seems to be workflow, not UI." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-colors resize-y font-mono text-sm leading-relaxed">${escapeHtml(p.live_notes||'')}</textarea></div><div><label class="block text-sm font-medium text-slate-300 mb-2">Phone / Call Notes <span class="text-slate-500 font-normal">— Your observations from the discovery call</span></label><textarea id="setup-notes" rows="6" placeholder="They seemed unsure about budget. Mentioned a hard deadline of Q3..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-colors resize-y font-mono text-sm leading-relaxed">${escapeHtml(p.phone_notes||'')}</textarea></div><div class="flex items-center gap-3 pt-4"><button id="btn-save-setup" class="btn-primary px-6 py-2.5 rounded-lg text-sm font-semibold text-white flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>Save & Continue</button><button id="btn-setup-to-pipeline" class="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors">Go to Pipeline →</button></div></div></div>`;
}

function renderStageRunnerScreen(){
  const p=currentProject;
  return `<div class="w-full flex flex-col md:flex-row h-[calc(100vh-64px)] no-print"><aside class="w-full md:w-64 bg-slate-900/50 border-r border-slate-800 flex flex-col"><div class="p-4 border-b border-slate-800"><h3 class="text-sm font-semibold text-slate-300 uppercase tracking-wider">Pipeline Stages</h3><p class="text-xs text-slate-500 mt-1">${escapeHtml(p.title||'Untitled')}</p></div><div class="flex-1 overflow-y-auto p-3 space-y-1">${STAGE_DEFS.map(def=>{const stage=p.stage_outputs[`stage_${def.id}`];const isActive=currentStageId===def.id;const status=stage?.status||'empty';return `<button class="stage-nav-btn w-full text-left px-3 py-2.5 rounded-lg transition-all flex items-center gap-3 ${isActive?'bg-slate-800 border border-slate-700':'hover:bg-slate-800/50'}" data-stage-id="${def.id}"><div class="relative"><div class="stage-dot w-2.5 h-2.5 rounded-full ${status}"></div>${status==='draft'?'<div class="absolute inset-0 rounded-full border border-amber-500/30 pulse-ring"></div>':''}</div><div class="flex-1 min-w-0"><div class="text-sm font-medium ${isActive?'text-white':'text-slate-300'}">${def.id}. ${def.name}</div><div class="text-xs text-slate-500 truncate">${def.role}</div></div>${status==='approved'?'<svg class="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>':''}${status==='stale'?'<svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>':''}</button>`;}).join('')}</div><div class="p-3 border-t border-slate-800"><button id="btn-export-from-runner" class="w-full px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>Export</button></div></aside><main class="flex-1 flex flex-col overflow-hidden">${renderStagePanel()}</main></div>`;
}

function renderStageInputBlock(key){
  let value='',label=key;
  if(key==='raw_message'){value=currentProject.raw_message;label='Raw Client Message';}
  else if(key==='live_notes'){value=currentProject.live_notes||'';label='Live Discovery Notes';}
  else if(key==='phone_notes'){value=currentProject.phone_notes;label='Phone/Call Notes';}
  else if(key.startsWith('stage_')){
    const stageNum=parseInt(key.split('_')[1]);
    const upstream=currentProject.stage_outputs[`stage_${stageNum}`];
    value=upstream?.current?.output_json?JSON.stringify(upstream.current.output_json,null,2):'(not yet generated)';
    label=`Stage ${stageNum} Output (${STAGE_DEFS[stageNum-1]?.name||key})`;
  }
  const isTextInput=key==='raw_message'||key==='live_notes'||key==='phone_notes';
  return `<div><label class="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1.5">${label}</label><div class="bg-slate-950 border border-slate-800 rounded-lg p-3 json-editor text-slate-300 overflow-x-auto max-h-48 overflow-y-auto">${isTextInput?`<pre class="whitespace-pre-wrap text-sm">${escapeHtml(value||'(empty)')}</pre>`:`<pre class="text-xs">${escapeHtml(value)}</pre>`}</div></div>`;
}

function renderQuestionsToAskNext(output){
  const summary=renderConsultantSummary(output);
  const questions=Array.isArray(output?.questions_to_ask_next)?output.questions_to_ask_next.filter(q=>typeof q==='string'&&q.trim()):[];
  if(!questions.length)return summary;
  return summary+`<div class="mb-4 bg-blue-950/20 border border-blue-900/40 rounded-lg p-4"><div class="flex items-center justify-between gap-3 mb-3"><h3 class="text-sm font-semibold text-blue-200">Questions to Ask Next</h3><button id="btn-copy-questions" class="text-xs px-3 py-1.5 rounded bg-blue-900/50 text-blue-100 hover:bg-blue-800/60 transition-colors">Copy Questions</button></div><ul class="list-disc pl-5 space-y-1 text-sm text-slate-300">${questions.map(q=>`<li>${escapeHtml(q)}</li>`).join('')}</ul></div>`;
}

function renderConsultantSummary(output){
  const internal=typeof output?.internal_summary==='string'?output.internal_summary.trim():'';
  const clientSafe=typeof output?.client_safe_summary==='string'?output.client_safe_summary.trim():'';
  if(!internal&&!clientSafe)return'';
  return `<div class="mb-4 bg-emerald-950/20 border border-emerald-900/40 rounded-lg p-4"><div class="flex items-center justify-between gap-3 mb-3"><h3 class="text-sm font-semibold text-emerald-200">Consultant Summary</h3><div class="flex items-center gap-2">${internal?'<button id="btn-copy-internal-summary" class="text-xs px-3 py-1.5 rounded bg-emerald-900/50 text-emerald-100 hover:bg-emerald-800/60 transition-colors">Copy Internal</button>':''}${clientSafe?'<button id="btn-copy-client-summary" class="text-xs px-3 py-1.5 rounded bg-emerald-900/50 text-emerald-100 hover:bg-emerald-800/60 transition-colors">Copy Client-Safe</button>':''}</div></div><div class="space-y-3 text-sm">${internal?`<div><div class="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Internal Summary</div><p class="text-slate-300 whitespace-pre-wrap">${escapeHtml(internal)}</p></div>`:''}${clientSafe?`<div><div class="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Client-Safe Summary</div><p class="text-slate-300 whitespace-pre-wrap">${escapeHtml(clientSafe)}</p></div>`:''}</div></div>`;
}

function renderStagePanel(){
  if(!currentStageId)return'';
  const def=STAGE_DEFS.find(s=>s.id===currentStageId);
  const stage=currentProject.stage_outputs[`stage_${currentStageId}`];
  const status=stage?.status||'empty';
  const output=stage?.current?.output_json;
  return `<div class="flex-1 overflow-y-auto p-4 md:p-6"><div class="mb-6"><div class="flex items-center gap-3 mb-2"><span class="badge ${status==='approved'?'badge-success':status==='draft'?'badge-warning':status==='stale'?'badge-error':'badge-ghost'}">${status.toUpperCase()}</span><h2 class="text-xl font-bold text-white">${def.name}</h2></div><p class="text-sm text-slate-400">${def.description} — <span class="text-slate-500">${def.role}</span></p>${status==='stale'?`<div class="mt-3 p-3 bg-red-950/30 border border-red-900/50 rounded-lg flex items-start gap-2"><svg class="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg><div><p class="text-sm font-medium text-red-300">Downstream data changed</p><p class="text-xs text-red-400/70 mt-0.5">An upstream stage was modified. Re-run this stage to refresh.</p></div></div>`:''}</div><div class="mb-6"><button id="toggle-inputs" class="flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-white transition-colors mb-2"><svg id="inputs-chevron" class="w-4 h-4 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>Inputs (${def.input_keys.length})</button><div id="inputs-content" class="collapsible-content open"><div class="bg-slate-900/50 border border-slate-800 rounded-lg p-4 space-y-4">${def.input_keys.map(renderStageInputBlock).join('')}</div></div></div><div class="flex flex-wrap items-center gap-2 mb-6"><button id="btn-run-stage" class="btn-primary px-5 py-2 rounded-lg text-sm font-semibold text-white flex items-center gap-2 ${isRunning?'opacity-50 cursor-not-allowed':''}" ${isRunning?'disabled':''}>${isRunning?`<svg class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> Running...`:`<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> Run Stage`}</button>${output?`<button id="btn-approve-stage" class="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-950/50 text-emerald-400 border border-emerald-900/50 hover:bg-emerald-900/30 transition-colors flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>${status==='approved'?'Approved':'Approve & Lock'}</button><button id="btn-rerun-stage" class="px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>Re-run</button>`:''}${stage?.history?.length?`<button id="btn-view-history" class="px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors">History (${stage.history.length})</button>`:''}</div>${output?`<div class="mb-6"><div class="flex items-center justify-between mb-2"><h3 class="text-sm font-semibold text-slate-300">Output</h3><div class="flex items-center gap-2">${stage.current?.structurer_used?'<span class="badge badge-info text-xs">Structurer</span>':''}${stage.current?.latency_ms?`<span class="text-xs text-slate-500">${stage.current.latency_ms}ms</span>`:''}</div></div>${renderQuestionsToAskNext(output)}<div class="bg-slate-900/50 border border-slate-800 rounded-lg overflow-hidden"><textarea id="stage-output-editor" rows="20" class="json-editor w-full bg-slate-950 text-slate-200 p-4 outline-none resize-y border-0" spellcheck="false">${escapeHtml(JSON.stringify(output,null,2))}</textarea></div><div class="mt-2 flex items-center justify-between"><span class="text-xs text-slate-500">Edit the JSON directly. Changes are saved when you click Save.</span><button id="btn-save-output" class="text-xs px-3 py-1.5 rounded bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors">Save Output</button></div></div>`:''}<div class="mb-6"><label class="block text-sm font-medium text-slate-300 mb-2">Stage Notes</label><textarea id="stage-notes" rows="3" placeholder="Your observations, decisions, or context for this stage..." class="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-600 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-colors resize-y text-sm">${escapeHtml(stage?.stage_notes||'')}</textarea></div></div>`;
}

function renderDeliverablesScreen(){
  const p=currentProject;
  const approvedStages=Object.values(p.stage_outputs).filter(s=>s.status==='approved').length;
  return `<div class="w-full max-w-4xl mx-auto p-6 fade-in"><div class="mb-8"><h2 class="text-2xl font-bold text-white">Deliverables</h2><p class="text-slate-400 mt-1">Export your discovery blueprint</p></div><div class="grid grid-cols-1 md:grid-cols-2 gap-6"><div class="bg-slate-900/60 border border-slate-800 rounded-xl p-6"><div class="flex items-center gap-3 mb-4"><div class="w-10 h-10 rounded-lg bg-emerald-950/50 border border-emerald-900/50 flex items-center justify-center"><svg class="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg></div><div><h3 class="font-semibold text-white">Discovery Primer</h3><p class="text-xs text-slate-500">Client-friendly summary</p></div></div><p class="text-sm text-slate-400 mb-4">A readable, executive-friendly document summarizing the discovery findings without technical jargon.</p><div class="space-y-2"><label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" id="export-client-exec" checked class="rounded border-slate-600 bg-slate-800 text-emerald-500"><span>Include Executive Summary</span></label><label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" id="export-client-stages" checked class="rounded border-slate-600 bg-slate-800 text-emerald-500"><span>Include All Stages (formatted)</span></label><label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" id="export-client-notes" class="rounded border-slate-600 bg-slate-800 text-emerald-500"><span>Include Stage Notes</span></label></div><div class="mt-4 flex gap-2"><button id="btn-preview-client" class="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white transition-colors flex items-center justify-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>Preview</button><button id="btn-export-client" class="flex-1 btn-primary px-4 py-2.5 rounded-lg text-sm font-semibold text-white flex items-center justify-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>Download</button></div></div><div class="bg-slate-900/60 border border-slate-800 rounded-xl p-6"><div class="flex items-center gap-3 mb-4"><div class="w-10 h-10 rounded-lg bg-blue-950/50 border border-blue-900/50 flex items-center justify-center"><svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/></svg></div><div><h3 class="font-semibold text-white">Engineering Plan</h3><p class="text-xs text-slate-500">Technical specification</p></div></div><p class="text-sm text-slate-400 mb-4">Full technical document with JSON outputs, architecture details, and risk registers for engineering teams.</p><div class="space-y-2"><label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" id="export-eng-json" checked class="rounded border-slate-600 bg-slate-800 text-emerald-500"><span>Include Raw JSON Outputs</span></label><label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer"><input type="checkbox" id="export-eng-metadata" checked class="rounded border-slate-600 bg-slate-800 text-emerald-500"><span>Include Model Metadata</span></label></div><div class="mt-4 flex gap-2"><button id="btn-preview-engineering" class="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white transition-colors flex items-center justify-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>Preview</button><button id="btn-export-engineering" class="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold bg-blue-600 text-white hover:bg-blue-500 transition-colors flex items-center justify-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>Download</button></div></div></div><div class="mt-6 bg-slate-900/60 border border-slate-800 rounded-xl p-6"><div class="flex items-center gap-3 mb-4"><div class="w-10 h-10 rounded-lg bg-purple-950/50 border border-purple-900/50 flex items-center justify-center"><svg class="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></div><div><h3 class="font-semibold text-white">JSON Bundle</h3><p class="text-xs text-slate-500">Machine-readable export</p></div></div><p class="text-sm text-slate-400 mb-4">Complete project data as JSON for backup, version control, or importing into other tools.</p><button id="btn-export-json" class="px-4 py-2.5 rounded-lg text-sm font-semibold bg-purple-600 text-white hover:bg-purple-500 transition-colors flex items-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>Export JSON Bundle</button></div><div class="mt-6 p-4 bg-slate-900/30 border border-slate-800 rounded-lg"><div class="flex items-center justify-between"><div class="flex items-center gap-2 text-sm text-slate-400"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg><span>${approvedStages} of 6 stages approved</span></div><button id="btn-regenerate-exports" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors flex items-center gap-1.5"><svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>Regenerate Exports</button></div></div></div>`;
}

function injectDiscoveryBriefCard(){
  if($('#btn-export-brief'))return;
  const grid=$('#btn-export-engineering')?.closest('.grid');
  if(!grid)return;
  grid.classList.remove('md:grid-cols-2');
  grid.classList.add('md:grid-cols-3');
  grid.insertAdjacentHTML('beforeend',`<div class="bg-slate-900/60 border border-slate-800 rounded-xl p-6"><div class="flex items-center gap-3 mb-4"><div class="w-10 h-10 rounded-lg bg-cyan-950/50 border border-cyan-900/50 flex items-center justify-center"><svg class="w-5 h-5 text-cyan-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2a4 4 0 014-4h6M9 7h.01M5 7h.01M5 12h.01M5 17h.01M9 12h.01M13 7h6"/></svg></div><div><h3 class="font-semibold text-white">Discovery Brief</h3><p class="text-xs text-slate-500">Short client-ready follow-up</p></div></div><p class="text-sm text-slate-400 mb-4">Short client-ready brief with intention, assumptions, risks, next questions, and proposed MVP direction.</p><div class="mt-4 flex gap-2"><button id="btn-preview-brief" class="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold bg-slate-700 text-slate-200 hover:bg-slate-600 hover:text-white transition-colors flex items-center justify-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>Preview</button><button id="btn-export-brief" class="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold bg-cyan-700 text-white hover:bg-cyan-600 transition-colors flex items-center justify-center gap-2"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>Download</button></div></div>`);
  $('#btn-export-brief')?.addEventListener('click',()=>{
    const md=generateDiscoveryBrief(currentProject);
    downloadFile(md,`${currentProject.title||'project'}-discovery-brief.md`,'text/markdown');
    showToast('Discovery brief downloaded','success');
  });
  $('#btn-preview-brief')?.addEventListener('click',()=>{
    const md=currentProject.exports?.brief||generateDiscoveryBrief(currentProject);
    renderDocumentPreview('Discovery Brief',md);
  });
}

function renderSettingsScreen(){
  return `<div class="w-full max-w-3xl mx-auto p-6 fade-in"><div class="mb-8"><h2 class="text-2xl font-bold text-white">Settings</h2><p class="text-slate-400 mt-1">Configure LLM providers and preferences</p></div><div class="space-y-6"><div class="bg-slate-900/60 border border-slate-800 rounded-xl p-6"><h3 class="font-semibold text-white mb-4 flex items-center gap-2"><svg class="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>LLM Providers</h3><div id="providers-list" class="space-y-4"></div><div class="mt-4 pt-4 border-t border-slate-800"><p class="text-xs text-slate-500">Edit provider settings below. API keys are stored locally in your browser.</p></div></div><div class="bg-slate-900/60 border border-slate-800 rounded-xl p-6"><h3 class="font-semibold text-white mb-4">Default Routing</h3><div class="space-y-3"><div><label class="block text-sm text-slate-300 mb-1">Stages 1-2 Provider</label><select id="setting-route-12" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm"><option value="remote_openai">OpenAI (Remote)</option><option value="laptop_local">LM Studio (Local)</option></select></div><div><label class="block text-sm text-slate-300 mb-1">Stages 3-10 Provider</label><select id="setting-route-36" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm"><option value="remote_openai" selected>OpenAI (Remote)</option><option value="laptop_local">LM Studio (Local)</option></select></div><div><label class="block text-sm text-slate-300 mb-1">Structurer Provider</label><select id="setting-route-structurer" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm"><option value="" selected>Disabled</option><option value="structurer_local">Structurer (Local)</option><option value="remote_openai">OpenAI (Remote)</option></select></div></div></div><div class="flex items-center gap-3"><button id="btn-save-settings" class="btn-primary px-5 py-2 rounded-lg text-sm font-semibold text-white">Save Settings</button><button id="btn-reset-settings" class="px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">Reset to Defaults</button></div></div></div>`;
}

async function renderProvidersList(){
  const container=$('#providers-list');
  if(!container)return;
  const settings=await db.getSetting('providers')||DEFAULT_PROVIDERS;
  container.innerHTML=Object.entries(settings).map(([id,p])=>`<div class="provider-card bg-slate-950 border border-slate-800 rounded-lg p-4 transition-colors"><div class="flex items-center justify-between mb-3"><div class="flex items-center gap-2"><span class="badge ${id==='remote_openai'?'badge-info':id==='structurer_local'?'badge-warning':'badge-success'}">${id}</span><span class="text-sm font-medium text-white">${p.name}</span></div></div><div class="grid grid-cols-1 gap-3"><div><label class="block text-xs text-slate-500 mb-1">Base URL</label><input type="text" data-provider="${id}" data-field="base_url" value="${escapeHtml(p.base_url)}" class="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:border-emerald-500 outline-none"></div><div class="grid grid-cols-2 gap-3"><div><label class="block text-xs text-slate-500 mb-1">API Key</label><input type="password" data-provider="${id}" data-field="api_key" value="${escapeHtml(p.api_key)}" placeholder="sk-..." class="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:border-emerald-500 outline-none"></div><div><label class="block text-xs text-slate-500 mb-1">Model</label><input type="text" data-provider="${id}" data-field="model" value="${escapeHtml(p.model)}" class="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-sm text-white focus:border-emerald-500 outline-none"></div></div></div></div>`).join('');
}

async function renderRoutingSettings(){
  const routing={...DEFAULT_ROUTING,...(await db.getSetting('routing')||{})};
  const route12=$('#setting-route-12');
  const route36=$('#setting-route-36');
  const structurer=$('#setting-route-structurer');
  if(route12)route12.value=routing.route12;
  if(route36)route36.value=routing.route36;
  if(structurer)structurer.value=routing.structurer;
}

async function preflightStageRun(project,stageId,providerId){
  const stageDef=STAGE_DEFS.find(s=>s.id===stageId);
  if(stageId===1&&!(project.raw_message||'').trim()&&!(project.live_notes||'').trim()){
    return 'Add a raw client message or live notes before running Stage 1.';
  }
  for(const key of stageDef.input_keys){
    if(!key.startsWith('stage_'))continue;
    const upstreamId=parseInt(key.split('_')[1]);
    const upstream=project.stage_outputs[`stage_${upstreamId}`];
    if(!upstream?.current?.output_json)return `Stage ${stageId} needs Stage ${upstreamId} output first.`;
  }
  const providers=await db.getSetting('providers')||DEFAULT_PROVIDERS;
  const provider=providers[providerId];
  if(!provider?.base_url||!provider?.model)return 'Provider is missing base URL or model.';
  if(providerId==='remote_openai'&&!provider.api_key)return 'OpenAI provider requires an API key.';
  return '';
}

// ==================== EVENT LISTENERS ====================
function attachListeners(){
  $$('.nav-btn').forEach(btn=>{btn.addEventListener('click',()=>{currentScreen=btn.dataset.screen;renderApp();});});
  $('#btn-new-project')?.addEventListener('click',()=>{currentProject=createEmptyProject();currentScreen='project-setup';renderApp();});
  $('#btn-import-json')?.addEventListener('click',()=>{$('#import-json-file')?.click();});
  $('#import-json-file')?.addEventListener('change',async(e)=>{
    const file=e.target.files?.[0];
    if(file)await importProjectFile(file);
    e.target.value='';
  });
  $('#btn-save-setup')?.addEventListener('click',async()=>{
    currentProject.title=$('#setup-title').value;
    currentProject.client_name=$('#setup-client').value;
    currentProject.raw_message=$('#setup-raw').value;
    currentProject.live_notes=$('#setup-live-notes').value;
    currentProject.phone_notes=$('#setup-notes').value;
    await db.saveProject(currentProject);
    showToast('Project saved','success');
  });
  $('#btn-setup-to-pipeline')?.addEventListener('click',async()=>{
    currentProject.title=$('#setup-title').value;
    currentProject.client_name=$('#setup-client').value;
    currentProject.raw_message=$('#setup-raw').value;
    currentProject.live_notes=$('#setup-live-notes').value;
    currentProject.phone_notes=$('#setup-notes').value;
    await db.saveProject(currentProject);
    currentScreen='stage-runner';currentStageId=1;renderApp();
  });
  $$('.stage-nav-btn').forEach(btn=>{btn.addEventListener('click',()=>{currentStageId=parseInt(btn.dataset.stageId);renderApp();});});
  $('#toggle-inputs')?.addEventListener('click',()=>{
    const content=$('#inputs-content');
    const chevron=$('#inputs-chevron');
    content.classList.toggle('open');
    chevron.style.transform=content.classList.contains('open')?'rotate(0deg)':'rotate(-90deg)';
  });
  $('#btn-run-stage')?.addEventListener('click',async()=>{
    if(isRunning)return;
    try{
      const settings={...DEFAULT_ROUTING,...(await db.getSetting('routing')||{})};
      const provider12=settings.route12;
      const provider36=settings.route36;
      const structurer=settings.structurer||'';
      const provider=currentStageId<=2?provider12:provider36;
      const preflightError=await preflightStageRun(currentProject,currentStageId,provider);
      if(preflightError){showToast(preflightError,'error');return;}
      isRunning=true;renderApp();
      const result=await runStage(currentProject,currentStageId,provider,structurer);
      currentProject.stage_outputs[`stage_${currentStageId}`]=result;
      refreshExports(currentProject);
      await db.saveProject(currentProject);
      showToast(result.status==='draft'?'Stage complete':'Stage failed - check output',result.status==='draft'?'success':'error');
    }catch(err){showToast('Error: '+err.message,'error');}
    isRunning=false;renderApp();
  });
  $('#btn-approve-stage')?.addEventListener('click',async()=>{
    const stage=currentProject.stage_outputs[`stage_${currentStageId}`];
    if(stage.status==='approved'){stage.status='draft';}
    else{stage.status='approved';stage.time_to_accept_seconds=Date.now()-new Date(stage.current.created_at).getTime();}
    await db.saveProject(currentProject);
    invalidateDownstream(currentProject,currentStageId);
    refreshExports(currentProject);
    await db.saveProject(currentProject);
    renderApp();
    showToast(stage.status==='approved'?'Stage approved':'Approval removed','success');
  });
  $('#btn-rerun-stage')?.addEventListener('click',async()=>{
    if(isRunning)return;
    try{
      const settings={...DEFAULT_ROUTING,...(await db.getSetting('routing')||{})};
      const provider=currentStageId<=2?settings.route12:settings.route36;
      const structurer=settings.structurer||'';
      const preflightError=await preflightStageRun(currentProject,currentStageId,provider);
      if(preflightError){showToast(preflightError,'error');return;}
      isRunning=true;renderApp();
      const result=await runStage(currentProject,currentStageId,provider,structurer);
      currentProject.stage_outputs[`stage_${currentStageId}`]=result;
      invalidateDownstream(currentProject,currentStageId);
      refreshExports(currentProject);
      await db.saveProject(currentProject);
      showToast('Stage re-run complete','success');
    }catch(err){showToast('Error: '+err.message,'error');}
    isRunning=false;renderApp();
  });
  $('#btn-save-output')?.addEventListener('click',async()=>{
    const editor=$('#stage-output-editor');
    try{
      const parsed=JSON.parse(editor.value);
      currentProject.stage_outputs[`stage_${currentStageId}`].current.output_json=parsed;
      currentProject.stage_outputs[`stage_${currentStageId}`].human_edits.push({timestamp:new Date().toISOString(),patch:'manual edit'});
      invalidateDownstream(currentProject,currentStageId);
      await db.saveProject(currentProject);
      showToast('Output saved','success');
      renderApp();
    }catch(err){showToast('Invalid JSON: '+err.message,'error');}
  });
  $('#btn-copy-questions')?.addEventListener('click',async()=>{
    const questions=currentProject.stage_outputs[`stage_${currentStageId}`]?.current?.output_json?.questions_to_ask_next||[];
    const text=questions.filter(q=>typeof q==='string'&&q.trim()).join('\n');
    try{
      await copyPlainText(text);
      showToast('Questions copied','success');
    }catch(err){showToast('Could not copy questions','error');}
  });
  $('#btn-copy-internal-summary')?.addEventListener('click',async()=>{
    const text=currentProject.stage_outputs[`stage_${currentStageId}`]?.current?.output_json?.internal_summary||'';
    try{
      await copyPlainText(text);
      showToast('Internal summary copied','success');
    }catch(err){showToast('Could not copy summary','error');}
  });
  $('#btn-copy-client-summary')?.addEventListener('click',async()=>{
    const text=currentProject.stage_outputs[`stage_${currentStageId}`]?.current?.output_json?.client_safe_summary||'';
    try{
      await copyPlainText(text);
      showToast('Client-safe summary copied','success');
    }catch(err){showToast('Could not copy summary','error');}
  });
  $('#stage-notes')?.addEventListener('blur',async()=>{
    currentProject.stage_outputs[`stage_${currentStageId}`].stage_notes=$('#stage-notes').value;
    await db.saveProject(currentProject);
  });
  $('#btn-export-from-runner')?.addEventListener('click',()=>{currentScreen='deliverables';renderApp();});
  $('#btn-export-client')?.addEventListener('click',()=>{
    const md=generateMarkdownExport(currentProject,'client',{
      includeExec:$('#export-client-exec')?.checked!==false,
      includeStages:$('#export-client-stages')?.checked!==false,
      includeNotes:$('#export-client-notes')?.checked===true
    });
    downloadFile(md,`${currentProject.title||'project'}-primer.md`,'text/markdown');
    showToast('Client primer downloaded','success');
  });
  $('#btn-preview-client')?.addEventListener('click',()=>{
    const md=currentProject.exports?.primer||generateMarkdownExport(currentProject,'client',{
      includeExec:$('#export-client-exec')?.checked!==false,
      includeStages:$('#export-client-stages')?.checked!==false,
      includeNotes:$('#export-client-notes')?.checked===true
    });
    renderDocumentPreview('Discovery Primer',md);
  });
  $('#btn-export-engineering')?.addEventListener('click',()=>{
    const md=generateMarkdownExport(currentProject,'engineering',{
      includeJson:$('#export-eng-json')?.checked!==false,
      includeMetadata:$('#export-eng-metadata')?.checked!==false
    });
    downloadFile(md,`${currentProject.title||'project'}-engineering.md`,'text/markdown');
    showToast('Engineering plan downloaded','success');
  });
  $('#btn-preview-engineering')?.addEventListener('click',()=>{
    const md=currentProject.exports?.engineering||generateMarkdownExport(currentProject,'engineering',{
      includeJson:$('#export-eng-json')?.checked!==false,
      includeMetadata:$('#export-eng-metadata')?.checked!==false
    });
    renderDocumentPreview('Engineering Plan',md);
  });
  $('#btn-export-json')?.addEventListener('click',()=>{
    const json=JSON.stringify(currentProject,null,2);
    downloadFile(json,`${currentProject.title||'project'}-bundle.json`,'application/json');
    showToast('JSON bundle downloaded','success');
  });
  $('#btn-regenerate-exports')?.addEventListener('click',async()=>{
    refreshExports(currentProject);
    await db.saveProject(currentProject);
    showToast('Exports regenerated','success');
  });
  $('#btn-save-settings')?.addEventListener('click',async()=>{
    const inputs=$$('#providers-list input');
    const settings=await db.getSetting('providers')||JSON.parse(JSON.stringify(DEFAULT_PROVIDERS));
    inputs.forEach(inp=>{
      const pid=inp.dataset.provider;
      const field=inp.dataset.field;
      if(settings[pid])settings[pid][field]=inp.value;
    });
    await db.setSetting('providers',settings);
    await db.setSetting('routing',{
      route12:$('#setting-route-12').value,
      route36:$('#setting-route-36').value,
      structurer:$('#setting-route-structurer').value
    });
    showToast('Settings saved','success');
  });
  $('#btn-reset-settings')?.addEventListener('click',async()=>{
    if(confirm('Reset all providers to defaults?')){
      await db.setSetting('providers',JSON.parse(JSON.stringify(DEFAULT_PROVIDERS)));
      await db.setSetting('routing',{...DEFAULT_ROUTING});
      renderProvidersList();
      renderRoutingSettings();
      showToast('Settings reset','info');
    }
  });
}

function downloadFile(content,filename,type){
  const blob=new Blob([content],{type});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=filename;
  document.body.appendChild(a);a.click();
  document.body.removeChild(a);URL.revokeObjectURL(url);
}

// ==================== INIT ====================
function initCrucible(){
  renderApp();
  showToast('Crucible loaded','success');
}

if(document.getElementById('app'))initCrucible();
else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initCrucible);
else initCrucible();



