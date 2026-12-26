import {z} from "zod";
const optional=(max:number)=>z.string().trim().max(max).default("");
export const emailSchema=z.string().trim().toLowerCase().email().max(254);
export const leadSchema=z.object({
 business:z.string().trim().min(2).max(140), industry:z.string().trim().min(2).max(100),
 name:z.string().trim().min(2).max(120),email:emailSchema,phone:optional(45),
 website:optional(300).refine(v=>!v||/^https?:\/\/[^\s]+$/i.test(v),"Enter an http or https URL."),
 description:z.string().trim().min(15).max(2400),audience:optional(800),objectives:optional(800),
 pages:optional(800),features:optional(800),design:optional(800),branding:optional(800),
 content:optional(800),requirements:optional(1200),budget:optional(120),timeline:optional(120),
 source:z.enum(["direct","email","organic","social","referral"]).default("direct"),
 confirmed:z.literal(true),trap:z.literal("").default(""),proof:optional(2100),
 requestId:z.string().uuid(),
});
export type Lead=z.infer<typeof leadSchema>;
export const feedbackSchema=z.object({token:z.string().length(43),message:z.string().trim().min(3).max(1800),action:z.enum(["feedback","changes","approve","quote"])});
export const contactSchema=z.object({name:z.string().trim().min(2).max(120),email:emailSchema,message:z.string().trim().min(15).max(2400),trap:z.literal("").default(""),proof:optional(2100)});
export const chatSchema=z.object({messages:z.array(z.object({role:z.enum(["user","assistant"]),content:z.string().trim().min(1).max(3800)})).min(1).max(18),conversationId:z.string().uuid(),proof:optional(2100)}).refine(v=>v.messages.at(-1)?.role==="user");

