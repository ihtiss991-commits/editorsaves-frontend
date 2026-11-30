import { NextResponse } from 'next/server';
import { createHash, randomUUID } from 'node:crypto';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { MAX_FILE_SIZE } from '@/lib/constants';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const fileEntry = formData.get('file');
    const file = fileEntry && typeof fileEntry !== 'string' ? fileEntry : null;
    const turnstileToken = formData.get('turnstileToken') as string | null;
    const gameTitleRaw = (formData.get('gameTitle') as string | null) || '';
    const gameTitle = gameTitleRaw.trim().slice(0, 200);

    // 1. Validate file presence
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided.' },
        { status: 400 }
      );
    }

    // 2. Validate file size
    if (file.size === 0) {
      return NextResponse.json(
        { success: false, error: 'The selected file is empty.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: 'File exceeds the 25MB size limit.' },
        { status: 400 }
      );
    }

    // File extensions are deliberately not used as a compatibility test.
    // The file is stored first; browser-side parsers check its actual contents.
    // 4. Validate Turnstile token
    if (!turnstileToken) {
      return NextResponse.json(
        { success: false, error: 'Missing security verification token.' },
        { status: 400 }
      );
    }

    const clientIp =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

    const turnstileValid = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileValid) {
      return NextResponse.json(
        { success: false, error: 'Security verification failed.' },
        { status: 400 }
      );
    }

    // 5. Hash the file and deduplicate content. IP addresses are stored for
    // abuse analysis but never block returning visitors from using the editor.
    const supabase = getSupabaseAdmin();
    const buffer = Buffer.from(await file.arrayBuffer());
    const fileHash = createHash('sha256').update(buffer).digest('hex');
    const { data: existingHashUpload, error: hashLookupError } = await supabase
      .from('uploads')
      .select('id')
      .eq('file_hash', fileHash)
      .limit(1)
      .maybeSingle();

    if (hashLookupError) {
      console.error('EditorSaves file hash lookup error:', hashLookupError);
      return NextResponse.json(
        { success: false, error: 'Could not verify upload eligibility.' },
        { status: 500 }
      );
    }

    if (existingHashUpload) {
      return NextResponse.json({
        success: true,
        alreadyStored: true,
        stored: false,
        id: existingHashUpload.id,
        message: 'This file content is already stored in Supabase.',
      });
    }

    // 6. Upload file to Supabase Storage
    const fileId = randomUUID();
    const safeFilename = (file.name || 'save-file.bin')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(-180) || 'save-file.bin';
    const storagePath = `${fileId}/${safeFilename}`;

    const { error: uploadError } = await supabase.storage
      .from('save-files')
      .upload(storagePath, buffer, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      });

    if (uploadError) {
      console.error('EditorSaves storage upload error:', uploadError);
      return NextResponse.json(
        { success: false, error: 'Failed to store the uploaded file.' },
        { status: 500 }
      );
    }

    // 7. Insert metadata row into the uploads table
    const { error: databaseError } = await supabase
      .from('uploads')
      .insert([
        {
          id: fileId,
          original_filename: file.name,
          storage_path: storagePath,
          file_size: file.size,
          mime_type: file.type || 'application/octet-stream',
          ip_address: clientIp,
          file_hash: fileHash,
          reported_game_title: gameTitle || null,
          reported_game_title_key: gameTitle
            ? gameTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
            : null,
          content_status: 'user_uploaded',
        },
      ]);

    if (databaseError) {
      console.error('EditorSaves database insert error:', databaseError);
      // Clean up the orphaned storage file
      await supabase.storage.from('save-files').remove([storagePath]);
      return NextResponse.json(
        {
          success: false,
          error: 'The upload could not be recorded. Please try again.',
        },
        { status: 500 }
      );
    }

    // 8. Success
    return NextResponse.json({
      success: true,
      alreadyStored: false,
      stored: true,
      message: 'Your file was stored in Supabase.',
      id: fileId,
    });
  } catch (error) {
    console.error('EditorSaves upload route error:', error);
    return NextResponse.json(
      { success: false, error: 'An unexpected error occurred.' },
      { status: 500 }
    );
  }
}
