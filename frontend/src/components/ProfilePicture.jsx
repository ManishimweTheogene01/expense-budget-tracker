
import { useEffect, useState } from "react";
import { Camera, User, LoaderCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../services/supabase";

export default function ProfilePicture() {
  const { user } = useAuth();

  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const avatarPath = user?.user_metadata?.avatar_path;

  useEffect(() => {
    let active = true;

    async function loadPicture() {
      if (!avatarPath) {
        setImageUrl("");
        return;
      }

      const { data, error } = await supabase.storage
        .from("profile-pictures")
        .createSignedUrl(avatarPath, 3600);

      if (active && !error) {
        setImageUrl(data.signedUrl);
      }
    }

    loadPicture();

    return () => {
      active = false;
    };
  }, [avatarPath]);

  async function handleUpload(event) {
    const file = event.target.files?.[0];

    if (!file || !user) return;

    setMessage("");

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be smaller than 5 MB.");
      return;
    }

    setUploading(true);

    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${user.id}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("profile-pictures")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          ...user.user_metadata,
          avatar_path: filePath,
        },
      });

      if (updateError) throw updateError;

      const { data, error: urlError } = await supabase.storage
        .from("profile-pictures")
        .createSignedUrl(filePath, 3600);

      if (urlError) throw urlError;

      setImageUrl(data.signedUrl);
      setMessage("Profile picture updated successfully.");
    } catch (error) {
      setMessage(error.message || "Failed to upload profile picture.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  const initials = (user?.user_metadata?.full_name || user?.email || "U")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

return (
  <div style={{ display: "flex", alignItems: "center" }}>
    <label
      title="Change profile picture"
      style={{
        position: "relative",
        width: "48px",
        height: "48px",
        borderRadius: "50%",
        overflow: "visible",
        flexShrink: 0,
        cursor: uploading ? "not-allowed" : "pointer",
      }}
    >
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          overflow: "hidden",
          background: "#eef2ff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#4f46e5",
          fontWeight: "700",
          fontSize: "17px",
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Profile"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        ) : (
          initials || <User size={22} />
        )}
      </div>

      <span
        style={{
          position: "absolute",
          bottom: "0",
          right: "0",
          width: "19px",
          height: "19px",
          borderRadius: "50%",
          background: "#4f46e5",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "2px solid #111827",
        }}
      >
        {uploading ? (
          <LoaderCircle size={11} />
        ) : (
          <Camera size={11} />
        )}
      </span>

      <input
        type="file"
        accept="image/*"
        onChange={handleUpload}
        disabled={uploading}
        hidden
      />
    </label>

    {message && (
      <span
        role="status"
        style={{
          fontSize: "10px",
          color: "#94a3b8",
          marginLeft: "6px",
        }}
      >
        {message}
      </span>
    )}
  </div>
);
}
