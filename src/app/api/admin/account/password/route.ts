import type { NextRequest } from "next/server";
import { requireAdminApi, signOut } from "@/lib/auth";
import { AppError, jsonError, jsonSuccess } from "@/lib/errors";
import { changeAdminPassword } from "@/services/auth.service";

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError(
        "INVALID_JSON",
        "Định dạng dữ liệu gửi lên không hợp lệ.",
        400,
      );
    }

    await changeAdminPassword(admin.id, body);

    // Clear the current browser's Auth.js cookie in addition to incrementing session_version.
    await signOut({ redirect: false });

    return jsonSuccess(
      {
        message: "Đổi mật khẩu thành công. Vui lòng đăng nhập lại.",
      },
      200,
    );
  } catch (error) {
    return jsonError(error);
  }
}

