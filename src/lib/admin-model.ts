import {z} from "zod";
import {statuses} from "./content";
export const sections={
 leads:{label:"Leads",collection:"leads"},demos:{label:"Demo previews",collection:"previews"},projects:{label:"Projects",collection:"projects"},customers:{label:"Customers",collection:"customers"},quotations:{label:"Quotations",collection:"quotations"},invoices:{label:"Invoices",collection:"invoices"},feedback:{label:"Customer feedback",collection:"feedback"},portfolio:{label:"Portfolio",collection:"portfolio"},services:{label:"Services",collection:"services"},industries:{label:"Industries",collection:"industries"},faqs:{label:"FAQs",collection:"faqs"},analytics:{label:"Analytics",collection:""},aio:{label:"AIO",collection:""},settings:{label:"Settings",collection:"settings"},emails:{label:"Email delivery",collection:"emailEvents"},
} as const;
export type Section=keyof typeof sections;
export function sectionKey(key:string):key is Section{return Object.prototype.hasOwnProperty.call(sections,key);}
const short=z.string().trim().min(1).max(180);
const text=z.string().trim().max(6000).default("");
const money=z.number().int().min(0).max(10000000000);
export const idSchema=z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
export const docSchema=z.object({
 title:short,customer:short,email:z.union([z.string().email().max(254),z.literal("")]).default(""),
 currency:z.enum(["USD","CAD","GBP","EUR","AUD","PKR"]).default("USD"),
 items:z.array(z.object({label:short,quantity:z.number().int().min(1).max(1000),unitMinor:money})).min(1).max(30),
 taxBps:z.number().int().min(0).max(10000).default(0),discountMinor:money.default(0),
 scope:text,terms:text,revisions:text,dueDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
});
export type DocumentData=z.infer<typeof docSchema>;
export function totals(data:DocumentData){
 const subtotal=data.items.reduce((sum,item)=>sum+item.quantity*item.unitMinor,0);
 const taxable=Math.max(0,subtotal-data.discountMinor);
 const tax=Math.round(taxable*data.taxBps/10000);
 return {subtotal,tax,total:taxable+tax};
}
export const adminAction=z.discriminatedUnion("action",[
 z.object({action:z.literal("saveLead"),id:idSchema,status:z.enum(statuses),note:z.string().trim().max(2500),followUp:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),assigned:z.string().trim().max(100).default("")}),
 z.object({action:z.literal("createPreview"),leadId:idSchema,title:short,industry:short,summary:text,url:z.string().url().max(600).or(z.literal("")).default(""),days:z.number().int().min(1).max(60),notify:z.boolean()}),
 z.object({action:z.literal("revokePreview"),id:idSchema}),
 z.object({action:z.literal("createDocument"),kind:z.enum(["invoices","quotations"]),data:docSchema}),
 z.object({action:z.literal("recordPayment"),id:idSchema,evidence:z.string().trim().min(4).max(400),confirmed:z.literal(true)}),
 z.object({action:z.literal("saveRecord"),section:z.enum(["projects","customers","portfolio","services","industries","faqs","settings"]),id:idSchema.optional(),title:short,description:text,details:text,email:z.union([z.string().email().max(254),z.literal("")]).default(""),status:z.enum(["Draft","Active","Review","Completed","Archived"]).default("Draft")}),
 z.object({action:z.literal("retryEmail"),id:idSchema}),
 z.object({action:z.literal("importLeads"),rows:z.array(z.object({business:short,name:short,email:z.string().trim().toLowerCase().email().max(254),description:z.string().trim().max(1800)})).min(1).max(100)}),
 z.object({action:z.literal("removeLead"),id:idSchema,confirmed:z.literal(true)}),
]);

