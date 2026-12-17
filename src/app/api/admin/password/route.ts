import { NextResponse } from "next/server";
import {
  verifyAdminAuth,
  verifyAdminPasswordAsync,
  hashAdminPassword,
  validateNewAdminPassword,
  invalidateAdminPasswordCache,
} from "@/lib/auth";
import { setAdminPasswordHash } from "@/lib/firestore";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: Request) {
  try {
    const isAuthorized = await verifyAdminAuth(request);
    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: "Accès non autorisé. Veuillez vous reconnecter." },
        { status: 401 }
      );
    }

    const clientIp = getClientIp(request);
    const rateCheck = checkRateLimit(`admin-password-change:${clientIp}`, {
      intervalMs: 15 * 60 * 1000,
      maxRequests: 5,
    });

    if (!rateCheck.success) {
      const waitMinutes = Math.ceil((rateCheck.resetTime - Date.now()) / 60000);
      return NextResponse.json(
        {
          success: false,
          error: `Trop de tentatives. Veuillez patienter ${waitMinutes} minute(s) avant de réessayer.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Requête invalide." },
        { status: 400 }
      );
    }

    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

    if (!currentPassword) {
      return NextResponse.json(
        { success: false, error: "Veuillez saisir votre mot de passe actuel." },
        { status: 400 }
      );
    }

    const isCurrentValid = await verifyAdminPasswordAsync(currentPassword);
    if (!isCurrentValid) {
      return NextResponse.json(
        { success: false, error: "Le mot de passe actuel est incorrect." },
        { status: 401 }
      );
    }

    const validation = validateNewAdminPassword(newPassword);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    const trimmedNew = newPassword.trim();
    if (trimmedNew !== confirmPassword.trim()) {
      return NextResponse.json(
        { success: false, error: "La confirmation ne correspond pas au nouveau mot de passe." },
        { status: 400 }
      );
    }

    if (trimmedNew === currentPassword) {
      return NextResponse.json(
        { success: false, error: "Le nouveau mot de passe doit être différent de l'actuel." },
        { status: 400 }
      );
    }

    const hashed = hashAdminPassword(trimmedNew);
    const saved = await setAdminPasswordHash(hashed);

    if (!saved) {
      return NextResponse.json(
        {
          success: false,
          error: "Impossible d'enregistrer le nouveau mot de passe sur la base de données. Vérifiez la connexion Firestore.",
        },
        { status: 500 }
      );
    }

    invalidateAdminPasswordCache();

    return NextResponse.json({
      success: true,
      message: "Mot de passe administrateur mis à jour avec succès.",
    });
  } catch (error) {
    console.error("POST /api/admin/password error:", error);
    return NextResponse.json(
      { success: false, error: "Erreur serveur lors du changement de mot de passe." },
      { status: 500 }
    );
  }
}
