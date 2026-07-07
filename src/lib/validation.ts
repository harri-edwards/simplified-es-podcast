import { z } from "zod";
import { bucketByKey, isLevel, type Level } from "./buckets";
import { isKnownClub } from "./clubs";

const shotSchema = z.object({
  club: z.string().min(1).max(8),
  calledBucket: z.string().min(1).max(24),
  actualDegrees: z.number().finite().min(-90).max(90),
  passIndex: z.number().int().min(0).max(1000),
  orderIndex: z.number().int().min(0).max(100000),
});

export const sessionCreateSchema = z
  .object({
    bag: z.array(z.string().min(1).max(8)).min(1).max(20),
    shotsPerClub: z.number().int().min(1).max(50),
    level: z.number().int().refine(isLevel, "level must be 1, 2 or 3"),
    notes: z.string().max(4000).nullish(),
    cueTag: z.string().max(120).nullish(),
    shots: z.array(shotSchema).min(1).max(2000),
    clientId: z.string().max(64).optional(),
  })
  .superRefine((data, ctx) => {
    const level = data.level as Level;
    // Every club referenced must be a known club and be in the bag.
    const bagSet = new Set(data.bag);
    for (const club of data.bag) {
      if (!isKnownClub(club)) {
        ctx.addIssue({ code: "custom", message: `unknown club: ${club}`, path: ["bag"] });
      }
    }
    data.shots.forEach((shot, i) => {
      if (!bagSet.has(shot.club)) {
        ctx.addIssue({
          code: "custom",
          message: `shot ${i} references club not in bag: ${shot.club}`,
          path: ["shots", i, "club"],
        });
      }
      if (!bucketByKey(shot.calledBucket, level)) {
        ctx.addIssue({
          code: "custom",
          message: `shot ${i} called bucket "${shot.calledBucket}" is not valid at level ${level}`,
          path: ["shots", i, "calledBucket"],
        });
      }
    });
  });

export type SessionCreateBody = z.infer<typeof sessionCreateSchema>;
