import type { OfflineProgress } from "../domain/offline.ts";
import type { FusionOutcome } from "../domain/forge.ts";
import type { EscrowStatus } from "../domain/economy.ts";

export type GameEvent =
  | {
      readonly type: "idle.offline_claimed";
      readonly playerId: string;
      readonly idempotencyKey: string;
      readonly progress: OfflineProgress;
    }
  | {
      readonly type: "monster.evolved";
      readonly playerId: string;
      readonly instanceId: string;
      readonly fromSpeciesId: string;
      readonly toSpeciesId: string;
    }
  | {
      readonly type: "forge.fusion_resolved";
      readonly playerId: string;
      readonly auditId: string;
      readonly outcome: FusionOutcome;
    }
  | {
      readonly type: "market.escrow_changed";
      readonly escrowId: string;
      readonly status: EscrowStatus;
      readonly buyerId: string | null;
    }
  | {
      readonly type: "profession.craft_completed";
      readonly playerId: string;
      readonly professionId: string;
      readonly recipeId: string;
      readonly quantity: number;
    }
  | {
      readonly type: "guild.gvg_score_recorded";
      readonly eventId: string;
      readonly guildId: string;
      readonly objectivePoints: number;
      readonly bossDamage: number;
    }
  | {
      readonly type: "pvp.command_accepted";
      readonly matchId: string;
      readonly playerId: string;
      readonly turn: number;
      readonly sequence: number;
      readonly resultHash: string;
    }
  | {
      readonly type: "rotation.window_changed";
      readonly rotationId: string;
      readonly status: "opened" | "closed";
    }
  | {
      readonly type: "season.feature_changed";
      readonly flagKey: string;
      readonly enabled: boolean;
    }
  | {
      readonly type: "payment.webhook_verified";
      readonly provider: string;
      readonly providerEventId: string;
      readonly intentId: string;
    };

export interface DomainEventPublisher {
  publish(event: GameEvent): Promise<void>;
}

export interface TransactionalOutbox {
  append(event: GameEvent, idempotencyKey: string, serverNowMs: number): Promise<void>;
}
