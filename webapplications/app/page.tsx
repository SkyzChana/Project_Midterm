import ImageUploader from "@/components/image-uploader"

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-background to-default-100">
      <div className="w-full max-w-2xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Snake Classification</h1>
          <p className="text-default-500">เลือกรูปภาพเพื่อประมวลผล</p>
        </div>

        {/* Image Uploader Component */}
        <ImageUploader serverEndpoint="https://darlena-interganglionic-hoyt.ngrok-free.dev/api/detect" />
      </div>
    </main>
  )
}
