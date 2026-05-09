import { GoogleGenAI } from "@google/genai";
import { Product } from "../types";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || "" 
});

export async function getStylistAdvice(product: Product) {
  try {
    const prompt = `Bạn là một AI Stylist chuyên nghiệp cho cửa hàng "Tiệm Nhà Mị". 
    Hãy tư vấn cách phối đồ và trang điểm cho khách hàng khi thuê sản phẩm sau:
    - Tên sản phẩm: ${product.name}
    - Loại: ${product.type}
    - Màu sắc: ${product.colors.join(', ')}
    - Đối tượng: ${product.gender}
    - Mô tả: ${product.description || 'N/A'}

    Yêu cầu tư vấn ngắn gọn, súc tích, chia thành các mục:
    1. Phối phụ kiện (Trang sức, túi xách, giày dép)
    2. Kiểu tóc & Trang điểm
    3. Hoàn cảnh sử dụng phù hợp (Lễ cưới, dự tiệc, chụp ảnh...)
    4. Lưu ý nhỏ để mặc đẹp hơn.

    Ngôn ngữ: Tiếng Việt, văn phong thân thiện, chuyên nghiệp, mang đậm phong cách Tiệm Nhà Mị. 
    Không dùng markdown quá phức tạp, dùng các emoji phù hợp.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Rất tiếc, AI Stylist đang bận một chút. Bạn vui lòng thử lại sau nhé! 🌸";
  }
}
