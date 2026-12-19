"use client";

import { UploadOneFile } from "@/actions/Media";
import { Cake, Media } from "@/types";
import { useQueryClient } from "@tanstack/react-query";
import hash from "object-hash";
import React, {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

// Empty UUID makes the API create a new media row on first save.
const defaultMedia: Partial<Media> = {
  url: undefined,
  altText: "",
  fileName: "",
  showInGallery: true,
  uuid: "",
};

// Create context
const MediaContext = createContext<{
  media: Partial<Media>;
  file: File | undefined;
  previewUrl: string | undefined;
  isSaving: boolean;
  handleFileChange: (
    event: React.ChangeEvent<HTMLInputElement>,
    del?: boolean,
  ) => void;
  setInitialState: (cake: Partial<Cake>) => void;
  updateValues: <K extends keyof Media>(key: K, value: Media[K]) => void;
  saveContext: () => void;
  hasChanged: boolean;
  setHasChanged: React.Dispatch<React.SetStateAction<boolean>>;
}>({
  media: defaultMedia,
  file: undefined,
  previewUrl: undefined,
  isSaving: false,
  handleFileChange: () => {},
  setInitialState: (cake: Partial<Cake>) => {},
  updateValues: () => {},
  saveContext: () => {},
  hasChanged: false,
  setHasChanged: () => {},
});

// Provider
export const MediaProvider = ({ children }: { children: ReactNode }) => {
  const [media, setMedia] = useState<Partial<Media>>(defaultMedia);
  const [hasChanged, setHasChanged] = useState(false);
  const initialHashRef = useRef<string>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [file, setFile] = useState<File | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    const currentHash = hash({
      media,
      file: file ? { name: file.name, size: file.size, type: file.type } : null,
    });
    if (!initialHashRef.current) {
      initialHashRef.current = currentHash;
    }
    setHasChanged(currentHash !== initialHashRef.current);
  }, [media, file]);

  function setInitialState(data: Partial<Media>) {
    if (data == media) return;
    setMedia(data);
    setPreviewUrl(data.url);
    initialHashRef.current = hash({
      media: data,
      file: file ? { name: file.name, size: file.size, type: file.type } : null,
    });
  }

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    del = false,
  ) => {
    const file = event.target.files?.[0];
    if (del) {
      setFile(undefined);
      setPreviewUrl(undefined);
      setMedia((prev) => {
        const tmp = {
          ...prev,
          url: undefined,
        };
        return tmp;
      });
      return;
    }
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setFile(file);
      // Default the name to the file name (without extension) if none was typed.
      setMedia((prev) =>
        prev.fileName
          ? prev
          : { ...prev, fileName: file.name.replace(/\.[^.]+$/, "") },
      );
    }
  };

  function updateValues<K extends keyof Media>(key: K, value: Media[K]) {
    setMedia((prev) => {
      const tmp = {
        ...prev,
        [key]: value,
      };
      return tmp;
    });
  }

  async function handleMediaSave() {
    const m = media as Media;
    if (!previewUrl) {
      toast.error("No file selected");
      throw new Error();
    }

    const formData = new FormData();
    formData.append("altText", m.altText);
    formData.append("fileName", m.fileName);
    formData.append("showInGallery", String(m.showInGallery));

    if (file) {
      formData.append("file", file);
    }

    const res = await UploadOneFile(formData, m.uuid);
    if (!res.success || !res.data) {
      throw new Error(res.message);
    }

    toast.success("Media saved successfully");
    // A new upload gets its UUID from the server. Move to its edit page so a
    // second save updates it instead of uploading a duplicate.
    if (res.data.uuid && res.data.uuid !== m.uuid) {
      router.replace(`/admin/media/edit/${res.data.uuid}`);
    }
    queryClient.invalidateQueries({ queryKey: ["admin-media"] });
  }

  async function saveContext() {
    setIsSaving(true);
    try {
      await handleMediaSave();
      initialHashRef.current = hash({
        media,
        file: file
          ? { name: file.name, size: file.size, type: file.type }
          : null,
      });
      setHasChanged(false);
    } catch (error) {
      toast.error("Error ocured. Changes not saved");
    }
    setIsSaving(false);
  }

  return (
    <MediaContext.Provider
      value={{
        previewUrl,
        handleFileChange,
        file,
        media,
        isSaving,
        setInitialState,
        updateValues,
        saveContext,
        hasChanged,
        setHasChanged,
      }}
    >
      {children}
    </MediaContext.Provider>
  );
};

// Hook to use cake context
export const useMedia = () => useContext(MediaContext);
