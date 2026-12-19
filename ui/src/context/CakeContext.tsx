"use client";

import { Cake, CakeType, Media } from "@/types";
import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
  useRef,
} from "react";
import hash from "object-hash";
import { SaveCake } from "@/actions/Cake";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { GetAllCakeTypes } from "@/actions/CakeType";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FIVE_MINUTE_CACHE } from "@/lib/const";

// Local placeholder shown until an image is picked. It has no id, so a new
// cake is saved without media instead of pointing at a row that may not exist.
const defaultMedia: Partial<Media> = {
  url: "/default-img.jpeg",
  altText: "default image placeholder",
  fileName: "default-img",
  contentType: "image/jpeg",
};

const defaultCakeData: Partial<Cake> = {
  name: "New cake",
  description: "",
  price: 10,
  isAvailable: true,
  media: defaultMedia,
  // Empty UUID makes the API create a new cake on first save.
  uuid: "",
};

// Create context
const CakeContext = createContext<{
  cake: Partial<Cake>;
  isSaving: boolean;
  cakeTypes: Partial<CakeType[]> | undefined;
  setInitialCakeState: (data: Partial<Cake>) => void;
  changeMedia: (media: Media) => void;
  updateCakeValues: <K extends keyof Cake>(key: K, value: Cake[K]) => void;
  saveCakeContext: () => void;
  hasChanged: boolean;
  setHasChanged: React.Dispatch<React.SetStateAction<boolean>>;
}>({
  cake: defaultCakeData,
  isSaving: false,
  cakeTypes: undefined,
  setInitialCakeState: () => {},
  changeMedia: (media: Media) => {},
  updateCakeValues: () => {},
  saveCakeContext: () => {},
  hasChanged: false,
  setHasChanged: () => {},
});

// Provider
export const CakeProvider = ({ children }: { children: ReactNode }) => {
  const [cake, setCake] = useState<Partial<Cake>>(defaultCakeData);
  // Shared with the category editor, which invalidates "cake-types" on save.
  const { data: cakeTypes } = useQuery({
    queryKey: ["cake-types"],
    queryFn: async () => (await GetAllCakeTypes({ pageSize: 100 })).data ?? [],
    staleTime: FIVE_MINUTE_CACHE,
  });
  const [hasChanged, setHasChanged] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const initialHashRef = useRef<string>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const currentHash = hash(cake);
    if (!initialHashRef.current) {
      initialHashRef.current = currentHash;
    }
    setHasChanged(currentHash !== initialHashRef.current);
  }, [cake]);

  function setInitialCakeState(data: Partial<Cake>) {
    if (data == cake) return;
    setCake(data);
    initialHashRef.current = hash(data);
  }

  function updateCakeValues<K extends keyof Cake>(key: K, value: Cake[K]) {
    setCake((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  // TODO when media is uploaded, it calls this function to change the context. but the url being sent is incorrect?? idk. this occurs in NewMediaForm in the edit cake page. should also occur in the new cake page

  function changeMedia(media: Media) {
    setCake((prev) => ({ ...prev, media: media }));
  }

  async function saveCakeContext() {
    setIsSaving(true);
    try {
      cake.cakeTypeId = cake.cakeType?.id;
      cake.mediaId = cake.media?.id;
      const res = await SaveCake(cake, cake.uuid);
      if (!res.success || !res.data) throw new Error(res.message);
      initialHashRef.current = hash(cake);
      setHasChanged(false);
      queryClient.invalidateQueries({ queryKey: ["admin-cake"] });

      toast.success("Saved successfully");
      // A new cake gets its UUID from the server. Move to its edit page so a
      // second save updates it instead of creating a duplicate.
      if (res.data.uuid && res.data.uuid !== cake.uuid) {
        router.replace(`/admin/cakes/edit/${res.data.uuid}`);
      }
    } catch (error) {
      toast.error("Error ocured. Changes not saved");
    }
    setIsSaving(false);
  }

  return (
    <CakeContext.Provider
      value={{
        cake,
        isSaving,
        cakeTypes,
        setInitialCakeState,
        updateCakeValues,
        saveCakeContext,
        hasChanged,
        changeMedia,
        setHasChanged,
      }}
    >
      {children}
    </CakeContext.Provider>
  );
};

// Hook to use cake context
export const useCake = () => useContext(CakeContext);
