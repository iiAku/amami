import { z } from "zod";

export const parsePeerInfo = z.object({
  id: z.string(),
  type: z.string(),
  name: z.string(),
  publicKey: z.string(),
  version: z.string(),
  protocolVersion: z.number().optional(),
  icon: z.string().optional(),
  appUrl: z.string().optional(),
  relayServer: z.string().optional(),
}).parse;
