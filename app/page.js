"use client";

import { useEffect } from "react";
import { supabase } from "../lib/supabase";

// Charge la base des aides depuis Supabase, au même format que l'ancien aides.json du prototype.
async function chargerBase() {
  if (!supabase) throw new Error("Supabase n'est pas configuré (.env.local).");
  const [deps, aides] = await Promise.all([
    supabase.from("departements").select("code, nom, region").order("code"),
    supabase.from("aides").select("*").order("id"),
  ]);
  if (deps.error) throw deps.error;
  if (aides.error) throw aides.error;
  return {
    departements: deps.data,
    aides: aides.data.map((a) => ({
      ...a,
      departements: a.departements ?? [],
      actif: a.actif ? "oui" : "non",
      prochaine_date_limite: a.prochaine_date_limite ?? "",
      montant_max_eur: a.montant_max_eur ?? "",
    })),
  };
}

export default function Accueil() {
  useEffect(() => {
    // En mode dev, React appelle cet effet deux fois : on évite de charger le script en double.
    if (document.getElementById("bordsub-app")) return;
    window.chargerBase = chargerBase;
    const s = document.createElement("script");
    s.id = "bordsub-app";
    s.src = "/bordsub-app.js?v=" + Date.now(); // toujours la dernière version du script
    document.body.appendChild(s);
  }, []);

  return (
    <>
      <div id="app"></div>
      <nav className="tabbar" id="tabbar" aria-label="Navigation principale"></nav>
    </>
  );
}
