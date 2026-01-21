"use client"

import React from "react"
import { useState, useRef, useCallback } from "react"
import { Button, Card, CardBody, Image, Progress } from "@heroui/react"
import { Upload, X, ImageIcon, CheckCircle, Target } from "lucide-react"

interface DetectionResult {
  class: string
  confidence: number
  processed_image_url: string
}

interface ImageUploaderProps {
  serverEndpoint?: string
}

export default function ImageUploader({ 
  serverEndpoint = "https://darlena-interganglionic-hoyt.ngrok-free.dev/api/detect" 
}: ImageUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [responseImage, setResponseImage] = useState<string | null>(null)
  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("กรุณาเลือกไฟล์รูปภาพเท่านั้น")
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setResponseImage(null)
    setError(null)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileSelect(file)
  }, [])

  const handleClear = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setResponseImage(null)
    setDetectionResult(null)
    setError(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleSubmit = async () => {
    if (!selectedFile) return

    setIsLoading(true)
    setError(null)
    setDetectionResult(null)

    console.log("[v0] Sending to:", serverEndpoint)
    console.log("[v0] File:", selectedFile.name, selectedFile.type, selectedFile.size)

    try {
      const formData = new FormData()
      // ใช้ field name "file" ตามที่ Flask server กำหนด
      formData.append("file", selectedFile)

      const response = await fetch(serverEndpoint, {
        method: "POST",
        body: formData,
      })

      console.log("[v0] Response status:", response.status)
      const data = await response.json()
      console.log("[v0] Response data:", data)

      if (!response.ok) {
        throw new Error(data.message || `Server error: ${response.status}`)
      }

      // ตรวจสอบ response จาก YOLO Detection API
      if (data.status === "success" && data.detection_results) {
        const result = data.detection_results
        setDetectionResult({
          class: result.class,
          confidence: result.confidence,
          processed_image_url: result.processed_image_url,
        })
        setResponseImage(result.processed_image_url)
      } else if (data.status === "error") {
        throw new Error(data.message || "Detection failed")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการส่งรูปภาพ")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      {/* Upload Area */}
      <Card className="border-2 border-dashed border-default-300 hover:border-primary transition-colors">
        <CardBody className="p-0">
          <div
            className={`relative flex flex-col items-center justify-center p-8 min-h-[300px] cursor-pointer transition-colors ${
              isDragging ? "bg-primary/10" : "hover:bg-default-100"
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleInputChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="relative w-full flex justify-center">
                <Image
                  src={previewUrl || "/placeholder.svg"}
                  alt="Preview"
                  className="max-h-[400px] object-contain rounded-lg"
                />
                <Button
                  isIconOnly
                  color="danger"
                  variant="solid"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleClear()
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 text-default-500">
                <div className="p-4 rounded-full bg-default-100">
                  <Upload className="w-10 h-10" />
                </div>
                <div className="text-center">
                  <p className="text-lg font-medium">คลิกเพื่อเลือกไฟล์</p>
                  {/* <p className="text-sm">หรือคลิกเพื่อเลือกไฟล์</p> */}
                </div>
                {/* <p className="text-xs text-default-400">รองรับ: JPG, PNG, GIF, WEBP</p> */}
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Error Message */}
      {error && (
        <Card className="bg-danger-50 border border-danger-200">
          <CardBody className="py-3 px-4">
            <p className="text-danger text-sm">{error}</p>
          </CardBody>
        </Card>
      )}

      {/* Submit Button */}
      <Button
        size="lg"
        className="w-full font-semibold bg-black text-white hover:bg-gray-800"
        isDisabled={!selectedFile || isLoading}
        isLoading={isLoading}
        onClick={handleSubmit}
      >
        {isLoading ? "กำลังตรวจสอบ..." : "ตรวจสอบ"}
      </Button>

      {/* Detection Results */}
      {detectionResult && (
        <Card className="overflow-hidden border border-success-200 bg-success-50/50">
          <CardBody className="p-4 space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-success" />
              <span className="font-semibold text-success-700">ผลการตรวจสอบ</span>
            </div>
            
            {/* Detection Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-background rounded-lg border">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="w-4 h-4 text-primary" />
                  <span className="text-xs text-default-500">ตรวจพบ</span>
                </div>
                <p className="font-bold text-lg text-foreground">{detectionResult.class}</p>
              </div>
              
              <div className="p-3 bg-background rounded-lg border">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle className="w-4 h-4 text-primary" />
                  <span className="text-xs text-default-500">ความมั่นใจ</span>
                </div>
                <p className="font-bold text-lg text-foreground">
                  {(detectionResult.confidence * 100).toFixed(2)}%
                </p>
                <Progress 
                  value={detectionResult.confidence * 100} 
                  color="success"
                  size="sm"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Processed Image */}
            <div className="pt-2 flex flex-col items-center">
              <div className="flex items-center gap-2 mb-3">
                {/* <ImageIcon className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-foreground">รูปภาพที่ประมวลผลแล้ว</span> */}
              </div>
              <Image
                src={responseImage || "/placeholder.svg"}
                // alt="Detection result"
                className="max-h-[500px] object-contain rounded-lg border"
              />
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  )
}
