import { z } from "zod";
import { ADS_RUNNER_OPTIONS, AD_BUDGET_OPTIONS, BUSINESS_OPTIONS, nameField, phoneField } from "@/lib/order-schema";
import { ADS_MCP } from "@/lib/site";

/**
 * Khách muốn gì — form chỉ hỏi khi đã có người chạy quảng cáo; không hỏi thì tính là thuê phòng marketing.
 */
export const INTEREST_OPTIONS = [
  {
    value: "key-mcp",
    label: "Giữ người đang chạy, mua Key Ads MCP",
    description: "AI hỗ trợ lên ads, báo cáo, tối ưu — tiết kiệm nhân sự và chi phí",
  },
  {
    value: "thue-phong-mkt",
    label: "Thuê Phòng Marketing Ads AI chạy hộ",
    description: `${ADS_MCP.price / 1_000_000} triệu/tháng, Nextgency tối ưu và báo cáo mỗi ngày`,
  },
] as const;

export type Interest = (typeof INTEREST_OPTIONS)[number]["value"];

type Options = ReadonlyArray<{ value: string; label: string }>;

const valuesOf = (options: Options) => options.map((o) => o.value) as [string, ...string[]];

/** Chữ hiển thị của một lựa chọn (để ghi vào thông báo Lark thay cho slug). */
export const labelOf = (options: Options, value: string) => options.find((o) => o.value === value)?.label ?? value;

/**
 * Form đăng ký tư vấn ở trang /auto-ads-ai — dùng chung cho form (client) và API (server).
 * Khác form đặt hàng: không có bước thanh toán, không tạo đơn; gửi xong là báo về Lark để đội ngũ liên hệ.
 */
export const consultInputSchema = z.object({
  name: nameField,
  phone: phoneField,
  // Không bắt buộc; có nhập thì phải đúng định dạng.
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(120, "Email quá dài")
    .refine((v) => !v || z.email().safeParse(v).success, "Email chưa đúng định dạng")
    .optional()
    .default(""),
  business: z.enum(valuesOf(BUSINESS_OPTIONS), "Vui lòng chọn lĩnh vực"),
  adsRunner: z.enum(valuesOf(ADS_RUNNER_OPTIONS), "Vui lòng chọn một mục"),
  adBudget: z.enum(valuesOf(AD_BUDGET_OPTIONS), "Vui lòng chọn một mức"),
  interest: z.enum(["key-mcp", "thue-phong-mkt"] satisfies Interest[]).optional().default("thue-phong-mkt"),
  // Thắc mắc / điều khách muốn được tư vấn — bắt buộc. 500 ký tự = độ dài cột `consult_leads.note`.
  note: z
    .string("Vui lòng ghi vấn đề bạn cần tư vấn")
    .trim()
    .min(1, "Vui lòng ghi vấn đề bạn cần tư vấn")
    .max(500, "Tối đa 500 ký tự"),
  // honeypot — người thật không thấy ô này
  website: z.string().max(0).optional().default(""),
});

export type ConsultInput = z.input<typeof consultInputSchema>;
export type ConsultData = z.output<typeof consultInputSchema>;
