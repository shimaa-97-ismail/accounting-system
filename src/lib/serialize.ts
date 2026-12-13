
import { Prisma } from "../generated/prisma/client"; 
/**
 * يحوّل نتيجة Prisma لـ plain object آمن للتمرير بين Server/Client.
 *
 * - Prisma.Decimal → string (بيحافظ على الدقة)
 * - BigInt → string
 *
 * استخدمها في:
 * - Server Actions (قبل الـ return)
 * - Server Components (قبل ما تمرر props لـ Client Component)
 */
export function serializePrisma<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (_, value) => {
      if (Prisma.Decimal.isDecimal(value)) {
        return Number(value);
      }
      if (typeof value === "bigint") {
        return value.toString();
      }
      return value;
    })
  );
}