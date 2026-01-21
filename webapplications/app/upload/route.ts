import { NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const image = formData.get("image") as File | null

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 })
    }

    // ตัวอย่าง: ส่งรูปเดิมกลับไป (สำหรับทดสอบ)
    // คุณสามารถแก้ไขส่วนนี้เพื่อเชื่อมต่อกับ server จริงได้
    
    const bytes = await image.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const base64 = buffer.toString("base64")
    const mimeType = image.type || "image/png"

    // ส่งกลับเป็น base64 image
    return NextResponse.json({
      success: true,
      message: "Image received successfully",
      image: `data:${mimeType};base64,${base64}`,
    })

    // หรือถ้าต้องการส่ง image โดยตรง:
    // return new NextResponse(buffer, {
    //   headers: {
    //     "Content-Type": mimeType,
    //   },
    // })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json(
      { error: "Failed to process image" },
      { status: 500 }
    )
  }
}
