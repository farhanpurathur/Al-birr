import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Please sign in to upload media." }, { status: 401 });
    }

    const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
    const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
    const uploadPreset = (process.env.CLOUDINARY_UPLOAD_PRESET || "").trim();

    if (!cloudName || (!uploadPreset && (!apiKey || !apiSecret))) {
      return NextResponse.json(
        {
          error:
            "Cloudinary credentials are incomplete. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local.",
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "swafwathul-quran").replace(/[^a-zA-Z0-9/_-]/g, "");
    const requestedType = String(formData.get("resourceType") || "auto");

    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    // Cloudinary treats audio files (webm, mp3, ogg, wav) under resource_type "video" or "auto"
    const resourceType =
      requestedType === "audio"
        ? "video"
        : ["image", "video", "raw", "auto"].includes(requestedType)
          ? requestedType
          : "auto";

    const uploadForm = new FormData();
    uploadForm.append("file", file);
    uploadForm.append("folder", folder);

    if (uploadPreset) {
      uploadForm.append("upload_preset", uploadPreset);
    } else {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const paramsToSign = `folder=${folder}&timestamp=${timestamp}`;
      const signature = crypto
        .createHash("sha1")
        .update(`${paramsToSign}${apiSecret}`)
        .digest("hex");

      uploadForm.append("api_key", apiKey);
      uploadForm.append("timestamp", timestamp);
      uploadForm.append("signature", signature);
    }

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`;
    let res: Response | null = null;
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        res = await fetch(cloudinaryUrl, {
          method: "POST",
          body: uploadForm,
        });
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!res) {
      throw lastErr instanceof Error ? lastErr : new Error("Network timeout reaching Cloudinary");
    }

    const data = await res.json();

    if (!res.ok) {
      const msg = data?.error?.message || "Cloudinary upload failed";
      const hint =
        msg.toLowerCase().includes("signature") || msg.toLowerCase().includes("cloud_name") || res.status === 401
          ? " Check that CLOUDINARY_CLOUD_NAME is your exact lowercase Cloudinary cloud name slug and CLOUDINARY_API_SECRET is your real API Secret (not your API Key)."
          : "";
      return NextResponse.json({ error: `${msg}.${hint}` }, { status: res.status || 400 });
    }

    return NextResponse.json({
      url: data.secure_url,
      public_id: data.public_id,
      resource_type: data.resource_type,
      format: data.format,
      bytes: data.bytes,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload error" },
      { status: 500 }
    );
  }
}
