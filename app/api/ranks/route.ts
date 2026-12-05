
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const uuid = searchParams.get("uuid")?.replace(/-/g, "").toLowerCase();
  const kitName = searchParams.get("kit");

  if (!uuid || !kitName) {
    return NextResponse.json(
      { error: "UUID und Kit müssen angegeben werden." },
      { status: 400 }
    );
  }

 const uuidWithDashes = uuid.replace(
  /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
  "$1-$2-$3-$4-$5"
);

const { data: profile, error: profileError } = await supabaseAdmin
  .from("profiles")
  .select("id, username")
  .in("minecraft_uuid", [
    uuid,
    uuidWithDashes,
    uuid.toUpperCase(),
    uuidWithDashes.toUpperCase(),
  ])
  .maybeSingle();
  if (profileError) {
    console.error("Profile error:", profileError);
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

  const { data: kit, error: kitError } = await supabaseAdmin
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

  const { data: ranks, error: rankError } = await supabaseAdmin
    .from("player_kit_ranks")
    .select("rank_code, is_retired")
    .eq("player_id", profile.id)
    .eq("kit_id", kit.id);

  if (rankError) {
    console.error("Rank error:", rankError);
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
    retired: rank.is_retired,
  });
}
