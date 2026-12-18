import z from "zod";

export const NewMediaFormSchema = z.object({
  altText: z.string().min(1, "Alt text is required"),
  fileName: z.string().min(1, "File name is required"),
  file: z
    .custom<File>((val) => val instanceof File, "A file is required")
    .refine((file) => file.size > 0, "File cannot be empty"),
});

export const NewSocialLinkForm = z.object({
  name: z.string().min(1, "Name is required"),
  icon: z.string().optional(),
  url: z.string().url("Url needs to be correct"),
  isActive: z.boolean().default(true).optional(),
});

export type NewMediaFormType = z.infer<typeof NewMediaFormSchema>;
export type NewSocialLinkType = z.infer<typeof NewSocialLinkForm>;
