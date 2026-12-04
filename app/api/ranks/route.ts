
import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";


export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const uuid = searchParams.get("uuid");
  const kitName = searchParams.get("kit");

  if (!uuid || !kitName) {
    return NextResponse.json(
      { error: "UUID und Kit müssen angegeben werden." },
      { status: 400 }
    );
  }

  // Minecraft-Spieler über seine UUID finden
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("minecraft_uuid", uuid)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json(
      { error: "Fehler beim Laden des Spielers." },
      { status: 500 }
    );
  }

  if (!profile) {
    return NextResponse.json(
      { error: "Spieler nicht gefunden." },
      { status: 404 }
    );
  }

  // Spielmodus finden
  const { data: kit, error: kitError } = await supabase
    .from("kits")
    .select("id, name")
    .eq("name", kitName)
    .maybeSingle();

  if (kitError || !kit) {
    return NextResponse.json(
      { error: "Spielmodus nicht gefunden." },
      { status: 404 }
    );
  }

  // Aktuelle und gegebenenfalls ehemalige Ränge laden
  const { data: ranks, error: rankError } = await supabase
    .from("player_kit_ranks")
    .select("rank_code, is_retired")
    .eq("player_id", profile.id)
    .eq("kit_id", kit.id);

  if (rankError) {
    return NextResponse.json(
      { error: "Fehler beim Laden des Ranges." },
      { status: 500 }
    );
  }

  const currentRank = ranks?.find(rank => !rank.is_retired);
  const retiredRank = ranks?.find(rank => rank.is_retired);

  const rank = currentRank ?? retiredRank;

  if (!rank) {
    return NextResponse.json(
      { error: "Kein Rang vorhanden." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    username: profile.username,
    uuid,
    kit: kit.name,
    rank: rank.rank_code,
    retired: rank.is_retired
  });
}
