import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  try {
    const tarballPath = path.join(
      process.cwd(),
      "public",
      "downloads",
      "whizpoint-checkout-1.0.0.tgz"
    );

    if (!fs.existsSync(tarballPath)) {
      // Fallback to packages directory
      const altPath = path.join(
        process.cwd(),
        "..",
        "packages",
        "whizpoint-checkout",
        "whizpoint-checkout-1.0.0.tgz"
      );
      if (fs.existsSync(altPath)) {
        const fileBuffer = fs.readFileSync(altPath);
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            "Content-Type": "application/gzip",
            "Content-Disposition": 'attachment; filename="whizpoint-checkout-1.0.0.tgz"',
            "Cache-Control": "public, max-age=3600",
          },
        });
      }

      return NextResponse.json({ error: "Package tarball not found" }, { status: 404 });
    }

    const fileBuffer = fs.readFileSync(tarballPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/gzip",
        "Content-Disposition": 'attachment; filename="whizpoint-checkout-1.0.0.tgz"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
