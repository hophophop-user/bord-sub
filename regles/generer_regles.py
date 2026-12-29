#!/usr/bin/env python3
"""questions-et-montants.txt + aides-metier.json -> public/regles-aides.json

Chaque règle garde l'empreinte des textes de la fiche qui l'ont inspirée (bénéficiaires, conditions, montant).
Si la fiche change dans la base, l'appli voit que l'empreinte ne correspond plus et revient aux conditions
officielles brutes, en attendant que la règle soit relue ici. Le script signale aussi les montants absents de la fiche.
"""
import json, pathlib, re, sys

ICI = pathlib.Path(__file__).parent
LIB = {
    "$T": "Budget total du projet",
    "$D": "Dépenses du projet concernées par l'aide",
    "$CE": "Salaires et cotisations des artistes (coût employeur)",
    "$BA": "Budget artistique",
    "$S": "Salaires bruts des artistes",
    "$LIC": "Déclarer votre activité d'entrepreneur de spectacles (licence). La démarche est en ligne, et il faut compter 30 jours.",
}
SANS_REGLE = {"REG-060", "REG-088", "DRA-013", "DRA-054"}  # rien à demander : catalogue, ou aide non applicable


def abrege(s):
    for k in sorted(LIB, key=len, reverse=True):
        s = s.replace(k, LIB[k])
    return s.strip()


def empreinte(a):
    """FNV-1a 32 bits sur les unités UTF-16, comme empreinte() dans bordsub-app.js."""
    t = "|".join(str(a.get(k) or "") for k in ("beneficiaires", "conditions_cles", "montant_resume")).encode("utf-16-le")
    h = 0x811C9DC5
    for i in range(0, len(t), 2):
        h = ((h ^ (t[i] | t[i + 1] << 8)) * 0x01000193) & 0xFFFFFFFF
    return format(h, "x")


def montant(l):
    r = {}
    m = re.match(r"\[(.+?)\]\s*(.*)", l)
    if m:
        r["l"], l = m.groups()
    for part in l.split(" ; "):
        k, v = part.split("=", 1)
        k = k.strip()
        if k in ("t", "u"):
            n, lab = v.split(":", 1)
            r.setdefault(k, []).append([float(n) if "." in n else int(n), abrege(lab)])
        elif k == "pp":
            n, lab = v.split(":", 1)
            r["pp"] = [int(n), abrege(lab)]
        elif k == "n":
            r["n"] = v.strip()
        elif k in ("p", "f", "pm", "min"):
            r[k] = int(v)
        else:
            sys.exit(f"Règle de montant inconnue : {part}")
    return r


def lire():
    blocs, cur = {}, None
    for no, l in enumerate((ICI / "questions-et-montants.txt").read_text("utf-8").splitlines(), 1):
        l = l.strip()
        if not l or l.startswith("#"):
            continue
        if l[0] == "@":
            cur = {"q": [], "m": []}
            for i in l[1:].split(","):
                if i.strip() in blocs:
                    sys.exit(f"Ligne {no} : {i.strip()} est décrit deux fois")
                blocs[i.strip()] = cur
        elif l[0] in "!~":
            q, _, x = l[1:].partition("::")
            if not x:
                sys.exit(f"Ligne {no} : il manque l'explication après ::")
            cur["q"].append([l[0], abrege(q), abrege(x)])
        elif l[0] == "€":
            cur["m"].append(montant(l[1:].strip()))
        else:
            sys.exit(f"Ligne {no} illisible : {l}")
    return blocs


def bloc_de(a, blocs):
    if a["id"] in blocs:
        return blocs[a["id"]]
    if a["organisme"] == "DRAC":
        if a["programme"].startswith("ADSV Musique – aide au projet"):
            return blocs["ADSV-projet"]
        if a["programme"].startswith("ADSV Musique – conventionnement"):
            return blocs["ADSV-convention"]
        if a["programme"].startswith("Soutien aux festivals de création"):
            return blocs["DRAC-festival"]
    return None


def main():
    source = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else sys.exit(__doc__)
    aides, blocs, out, alertes = json.loads(source.read_text("utf-8"))["aides"], lire(), {}, []
    for a in aides:
        b = bloc_de(a, blocs)
        if not b:
            if a["id"] not in SANS_REGLE:
                alertes.append(f"{a['id']} : pas de questions, l'appli affichera les conditions officielles")
            continue
        texte = re.sub(r"(?<=\d)[\s\u202f\u00a0](?=\d{3})", "", a["montant_resume"] or "")
        nombres = {int(n) for n in re.findall(r"\d+", texte)}
        for m in b["m"]:
            for n in [x[0] for x in m.get("t", []) + m.get("u", [])] + [m[k] for k in ("p", "f", "min") if k in m] + ([m["pp"][0]] if "pp" in m else []):
                taux = [x[0] for x in m.get("t", [])]
                deduit = n == sum(sorted(nombres)[-2:]) or any(n * 100 == x * y for x in taux for y in nombres)  # somme ou taux × plafond de dépenses
                if n not in nombres and not deduit:
                    alertes.append(f"{a['id']} : {n} n'est pas écrit dans « {a['montant_resume']} »")
        for n in re.findall(r"\d+", re.sub(r"(?<=\d) (?=\d{3})", "", " ".join(q[1] + " " + q[2].replace(LIB["$LIC"], "") for q in b["q"]))):
            tout = re.sub(r"(?<=\d)[\s\u202f\u00a0](?=\d{3})", "", json.dumps(a, ensure_ascii=False))
            if n not in re.findall(r"\d+", tout):
                alertes.append(f"{a['id']} : la question cite {n}, absent de la fiche")
        out[a["id"]] = {"h": empreinte(a), "q": b["q"], "m": b["m"]}
    connus = {a["id"] for a in aides} | {"ADSV-projet", "ADSV-convention", "DRAC-festival"}
    alertes += [f"{i} : absent de la base" for i in blocs if i not in connus]
    cible = ICI.parent / "public" / "regles-aides.json"
    cible.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n", "utf-8")
    print(f"{len(out)} aides sur {len(aides)} avec questions, {sum(1 for v in out.values() if v['m'])} avec une règle de montant")
    print("\n".join(alertes) or "Aucune alerte")


main()
