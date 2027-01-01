"use client";

import {
  PartnerEntryView,
} from "@/components/partner/PartnerEntryView";
import { PartnerFeedCard } from "@/components/partner/PartnerFeedCard";
import { PartnerWritingRoom } from "@/components/partner/PartnerWritingRoom";
import {
  CircleEntryView,
  CircleFeedCard,
  CircleWritingRoom,
} from "@/components/rooms/circle/CircleRoom";
import {
  GymEntryView,
  GymFeedCard,
  GymWritingRoom,
} from "@/components/rooms/gym/GymRoom";
import {
  TechEntryView,
  TechFeedCard,
  TechWritingRoom,
} from "@/components/rooms/tech/TechRoom";
import {
  WanderEntryView,
  WanderFeedCard,
  WanderWritingRoom,
} from "@/components/rooms/wander/WanderRoom";
import type { RoomSavePayload } from "@/hooks/useRoomComposer";
import type { CategoryKey, MemoryEntry } from "@/types/memory";

interface RoomWritingScreenProps {
  category: CategoryKey;
  initialEntry?: MemoryEntry | null;
  onClose: () => void;
  onSave: (draft: RoomSavePayload) => void;
  footerActionLabel?: string;
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export function RoomWritingScreen({
  category,
  initialEntry = null,
  onClose,
  onSave,
  footerActionLabel,
  secondaryAction,
}: RoomWritingScreenProps) {
  switch (category) {
    case "tech":
      return (
        <TechWritingRoom
          initialEntry={initialEntry}
          onClose={onClose}
          onSave={onSave}
          footerActionLabel={footerActionLabel}
          secondaryAction={secondaryAction}
        />
      );
    case "gym":
      return (
        <GymWritingRoom
          initialEntry={initialEntry}
          onClose={onClose}
          onSave={onSave}
          footerActionLabel={footerActionLabel}
          secondaryAction={secondaryAction}
        />
      );
    case "love":
      return (
        <PartnerWritingRoom
          initialEntry={initialEntry}
          onClose={onClose}
          onSave={onSave}
          footerActionLabel={footerActionLabel}
          secondaryAction={secondaryAction}
        />
      );
    case "circle":
      return (
        <CircleWritingRoom
          initialEntry={initialEntry}
          onClose={onClose}
          onSave={onSave}
          footerActionLabel={footerActionLabel}
          secondaryAction={secondaryAction}
        />
      );
    case "wander":
      return (
        <WanderWritingRoom
          initialEntry={initialEntry}
          onClose={onClose}
          onSave={onSave}
          footerActionLabel={footerActionLabel}
          secondaryAction={secondaryAction}
        />
      );
  }
}

export function RoomFeedCard({
  entry,
  onOpen,
}: {
  entry: MemoryEntry;
  onOpen: (entry: MemoryEntry) => void;
}) {
  switch (entry.category) {
    case "tech":
      return <TechFeedCard entry={entry} onOpen={onOpen} />;
    case "gym":
      return <GymFeedCard entry={entry} onOpen={onOpen} />;
    case "love":
      return <PartnerFeedCard entry={entry} onOpen={onOpen} />;
    case "circle":
      return <CircleFeedCard entry={entry} onOpen={onOpen} />;
    case "wander":
      return <WanderFeedCard entry={entry} onOpen={onOpen} />;
  }
}

export function RoomEntryView({
  entry,
  onBack,
  onEdit,
  onDelete,
  onAddFollowUp,
}: {
  entry: MemoryEntry;
  onBack: () => void;
  onEdit: (entry: MemoryEntry) => void;
  onDelete: (entryId: string) => void;
  onAddFollowUp: (entryId: string, text: string) => void;
}) {
  switch (entry.category) {
    case "tech":
      return (
        <TechEntryView
          entry={entry}
          onBack={onBack}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddFollowUp={onAddFollowUp}
        />
      );
    case "gym":
      return (
        <GymEntryView
          entry={entry}
          onBack={onBack}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddFollowUp={onAddFollowUp}
        />
      );
    case "love":
      return (
        <PartnerEntryView
          entry={entry}
          onBack={onBack}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddFollowUp={onAddFollowUp}
        />
      );
    case "circle":
      return (
        <CircleEntryView
          entry={entry}
          onBack={onBack}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddFollowUp={onAddFollowUp}
        />
      );
    case "wander":
      return (
        <WanderEntryView
          entry={entry}
          onBack={onBack}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddFollowUp={onAddFollowUp}
        />
      );
  }
}
