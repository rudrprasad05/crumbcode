"use client";

import { GetAllContactMessages, MarkMessageRead } from "@/actions/ContactMessage";
import { MessageDetail } from "@/components/admin/messages/message-detail";
import { MessageList } from "@/components/admin/messages/message-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContactMessage, ContactMessageStatus } from "@/types";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search } from "lucide-react";
import { useEffect, useState } from "react";

const PAGE_SIZE = 20;
const STATUS_TABS: { value: "ALL" | ContactMessageStatus; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: ContactMessageStatus.NEW, label: "New" },
  { value: ContactMessageStatus.IN_PROGRESS, label: "In progress" },
  { value: ContactMessageStatus.DONE, label: "Done" },
];

export default function MessagesPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | ContactMessageStatus>("ALL");
  const [page, setPage] = useState(1);
  const [selectedUuid, setSelectedUuid] = useState<string | null>(null);

  // Debounce typing so each keystroke does not hit the API.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const query = useQuery({
    queryKey: ["admin-messages", { search, status, page }],
    queryFn: () =>
      GetAllContactMessages({
        pageNumber: page,
        pageSize: PAGE_SIZE,
        search: search || undefined,
        status: status === "ALL" ? undefined : status,
      }),
    placeholderData: keepPreviousData,
  });

  const messages = query.data?.data ?? [];
  const totalPages = query.data?.meta?.totalPages ?? 1;
  const selected = messages.find((m) => m.uuid === selectedUuid) ?? null;

  async function handleSelect(message: ContactMessage) {
    setSelectedUuid(message.uuid);
    if (!message.isRead) {
      await MarkMessageRead(message.uuid, true);
      queryClient.invalidateQueries({ queryKey: ["admin-messages"] });
    }
  }

  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col bg-background rounded-md border">
      <div className="border-b px-6 py-4 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Messages</h1>
          <p className="text-sm text-muted-foreground">
            Enquiries from the contact form. Reply by email, then mark them done.
          </p>
        </div>
        <div className="flex flex-col md:flex-row gap-4 md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name, email or message..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-10"
            />
          </div>
          <Tabs
            value={status}
            onValueChange={(v) => {
              setStatus(v as typeof status);
              setPage(1);
            }}
          >
            <TabsList>
              {STATUS_TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {query.isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-1/3 border-r flex flex-col">
          <div className="flex-1 overflow-hidden">
            {query.isLoading ? (
              <div className="p-6">
                <Loader2 className="animate-spin" />
              </div>
            ) : query.isError ? (
              <div className="p-6 text-red-500">Could not load messages.</div>
            ) : (
              <MessageList
                messages={messages}
                selectedMessage={selected}
                onSelectMessage={handleSelect}
              />
            )}
          </div>
          {totalPages > 1 && (
            <div className="border-t p-2 flex items-center justify-between text-sm">
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <span className="text-muted-foreground">
                {page} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </div>

        <div className="flex-1">
          {selected ? (
            <MessageDetail message={selected} onDeleted={() => setSelectedUuid(null)} />
          ) : (
            <div className="h-full flex items-center justify-center text-muted-foreground">
              <p className="text-lg">Select a message to view it</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
