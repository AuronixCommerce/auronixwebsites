export const site = {name:"Auronix Websites", parent:"Auronix Commerce LLC", domain:"https://websites.auronixcommerce.com", email:"business@auronixcommerce.com", tagline:"We build websites that mean business."};
export const services = [
  ["business-websites","Business websites","Help customers understand, trust and contact your business.","Service pages|Inquiry flows|Search-friendly structure"],
  ["ecommerce","Shopify & e-commerce","Make products easier to discover and buy.","Storefront design|Product pages|Checkout integration planning"],
  ["redesign","Website redesign","Modernize your website while preserving what already works.","Website audit|Content architecture|Responsive design"],
  ["landing-pages","Landing pages","Give a campaign one clear goal and a compelling next step.","Offer positioning|Lead forms|Campaign pages"],
  ["portfolios","Portfolio websites","Give your work the space and context it deserves.","Case studies|Editorial layouts|Galleries"],
  ["web-applications","Custom web applications","Build a web tool around how your team actually works.","Data-driven workflows|Roles and access|Integrations"],
  ["ai-integration","AI integration","Put AI to work on specific customer or business tasks.","Planning assistants|Knowledge retrieval|Validated workflows"],
  ["maintenance","Website maintenance","Agree a practical scope for updates, fixes and ongoing care.","Content updates|Security review|Performance review"],
].map(([slug,title,description,features])=>({slug,title,description,features:features.split("|")}));
export const industries = [
  ["restaurants","Restaurants","Maison Vale","An evening worth remembering.","Seasonal dining and reservations","Roasted seasonal vegetables|Braised short rib|Dark chocolate crémeux","Request a table"],
  ["cafes","Cafés","Folio Coffee","Slow mornings.","The neighborhood specialty coffee counter","House espresso|Oat flat white|Single-origin filter","Ask about the café"],
  ["salons","Salons","Serein Studio","Soft by nature.","A calm hair and treatment studio","Signature cut|Colour consultation|Scalp treatment","Request an appointment"],
  ["retail","Retail shops","Forma Goods","Objects for living.","Independent homeware and everyday essentials","Stoneware vessel|Linen bag|Oak serving board","Browse the collection"],
  ["professional-services","Professional services","Northfield Advisory","Clarity for what comes next.","Independent consulting for growing businesses","Business strategy|Operations review|Growth planning","Request a consultation"],
].map(([slug,title,brand,line,description,products,action],index)=>({slug,title,brand,line,description,products:products.split("|"),action,index}));
export type Industry = typeof industries[number];
export const projects = [
  {slug:"auronix-commerce",title:"Auronix Commerce",category:"Commerce operations",url:"https://auronixcommerce.com",description:"Our parent company’s public commerce, supplier partnership and marketplace operations website."},
  {slug:"snuzeiiii",title:"Scout",category:"Search",url:"https://snuzeiiii.auronixcommerce.com",description:"Scout by Auronix brings web, image, news and video search together with AIO summaries, source comparisons and a personal research library."},
  {slug:"clipmoss-studio",title:"Clipmoss Studio",category:"Creative studio",url:"https://clipmoss.auronixcommerce.com",description:"An internal brand and web experience for a short-form product video service."},
  {slug:"kesar-lane",title:"Kesar Lane",category:"Shopify storefront",url:"https://kesarlane.shop",description:"An internally developed retail brand and storefront project."},
];
export const steps = ["Request a free demo","Receive a personalised homepage concept","Review the design direction","Receive a custom quotation","Begin development","Review and request revisions","Launch the finished website"];
export const faqs = [
  ["What does the free demo include?","A personalised homepage design concept for your business. You can review it before deciding whether to commission a complete website."],
  ["How much does development cost?","We prepare a custom quotation once we understand your objectives, scope and requested functionality."],
  ["Who owns the domain and website?","We agree domain ownership, hosting arrangements, source handover and any recurring costs in your quotation."],
  ["Can I request revisions?","You can give feedback on your concept. Paid development includes the revision allowance agreed in your quotation."],
  ["Can you redesign an existing website?","Yes. We assess its content, structure and migration requirements before proposing a redesign."],
];
export const statuses = ["Request received","Under review","Demo in development","Demo ready","Feedback requested","Quotation prepared","Approved","Development in progress","Revision stage","Completed","Cancelled"] as const;
export const nav = [["Services","/services"],["Our Work","/work"],["Industries","/industries"],["Live Demos","/demos"],["About","/about"]] as const;

