"use client";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { optional, z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { toast } from "sonner";
import { ContactMessageTypes } from "@/types";
import { CreateMessage } from "@/actions/ContactMessage";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";

const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email"),
  message: z.string().min(2, "Minumum Message of 2 characters is required"),
  type: z.nativeEnum(ContactMessageTypes),
  website: z.string().optional(), // honeypot, hidden from people
});

export type ContactFormValues = z.infer<typeof contactSchema>;

export default function ContactForm() {
  const [isMessageSent, setIsMessageSent] = useState(false);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      message: "",
      type: ContactMessageTypes.INFO,
      website: "",
    },
  });

  const onSubmit = async (data: ContactFormValues) => {
    try {
      const res = await CreateMessage(data);
      if (!res?.success) throw new Error("failed");
      setIsMessageSent(true);
      toast.success("Message Sent");
      form.reset();
    } catch {
      toast.error("Could not send your message", {
        description: "Please try again in a few minutes.",
      });
    }
  };

  if (isMessageSent) {
    return (
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Your message has been sent</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              We'll be in touch shortly. Please check your email inbox and spam
              folder
            </CardDescription>
            <CardDescription>
              You can also reach us through our social channels below.
            </CardDescription>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4 max-w-xl mx-auto"
      >
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
          {...form.register("website")}
        />
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter your name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="Enter email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Enquiry Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={ContactMessageTypes.INFO}>
                    General Info
                  </SelectItem>
                  <SelectItem value={ContactMessageTypes.ORDER}>
                    Cake Order
                  </SelectItem>
                  <SelectItem value={ContactMessageTypes.UPDATE}>
                    Order Updates
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Message</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Write your message here..."
                  className="min-h-[120px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="bg-rose-600 hover:bg-rose-700 text-white"
        >
          Submit
        </Button>
      </form>
    </Form>
  );
}
