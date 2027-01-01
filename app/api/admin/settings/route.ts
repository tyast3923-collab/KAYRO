import { NextResponse } from "next/server";
import { getSettings, saveSettings } from "@/lib/settings";
import { getAdminFromRequest } from "@/lib/apiAuth";
import { settingsUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  return NextResponse.json({ settings: await getSettings() });
}

export async function PUT(request: Request) {
  const admin = await getAdminFromRequest(request);
  if (!admin) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue.message, field: issue.path[0] ?? null }, { status: 422 });
  }
  const data = parsed.data;

  const cityFees: Record<string, number> = {};
  for (const { city, fee } of data.cityFees) {
    const key = city.trim();
    if (key) cityFees[key] = fee;
  }

  await saveSettings({
    shopName: data.shopName,
    tagline: data.tagline,
    description: data.description,
    logoUrl: data.logoUrl,
    bannerUrl: data.bannerUrl,
    bannerTitle: data.bannerTitle,
    bannerLink: data.bannerLink,
    primaryColor: data.primaryColor,
    facebookUrl: data.facebookUrl,
    instagramUrl: data.instagramUrl,
    tiktokUrl: data.tiktokUrl,
    whatsapp: data.whatsapp,
    contactPhone: data.contactPhone,
    defaultDeliveryFee: data.defaultDeliveryFee,
    cityFees,
    maxQuantity: data.maxQuantity,
    testimonials: data.testimonials,
  });

  return NextResponse.json({ settings: await getSettings() });
}
