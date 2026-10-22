/**
 * Cloudflare R2 Storage Service (S3-Compatible)
 *
 * Handles file operations with Cloudflare R2 object storage:
 * - Uploading buffers (WebP book covers, profile images)
 * - Deleting objects
 * - Object existence verification
 * - Public URL generation with fallback to local paths
 *
 * Cloudflare R2 Docs Reference:
 * - Endpoint: https://<ACCOUNT_ID>.r2.cloudflarestorage.com
 * - Region: 'auto'
 */

const {
    S3Client,
    PutObjectCommand,
    DeleteObjectCommand,
    DeleteObjectsCommand,
    HeadObjectCommand,
    ListObjectsV2Command
} = require('@aws-sdk/client-s3');

let s3ClientInstance = null;

/**
 * Checks if all required Cloudflare R2 credentials and bucket configurations are present.
 * @returns {boolean}
 */
function isR2Configured() {
    return Boolean(
        process.env.R2_ACCOUNT_ID &&
        process.env.R2_ACCESS_KEY_ID &&
        process.env.R2_SECRET_ACCESS_KEY &&
        process.env.R2_BUCKET_NAME
    );
}

/**
 * Gets or initializes the S3Client configured for Cloudflare R2.
 * @returns {S3Client|null}
 */
function getR2Client() {
    if (!isR2Configured()) {
        return null;
    }

    if (!s3ClientInstance) {
        const accountId = process.env.R2_ACCOUNT_ID.trim();
        s3ClientInstance = new S3Client({
            region: 'auto',
            endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
            credentials: {
                accessKeyId: process.env.R2_ACCESS_KEY_ID.trim(),
                secretAccessKey: process.env.R2_SECRET_ACCESS_KEY.trim(),
            },
            requestChecksumCalculation: 'WHEN_REQUIRED',
            responseChecksumValidation: 'WHEN_REQUIRED',
        });
    }

    return s3ClientInstance;
}

/**
 * Normalizes a storage key by removing leading slashes.
 * @param {string} key
 * @returns {string}
 */
function normalizeKey(key) {
    if (!key) return '';
    return key.replace(/^\/+/, '');
}

/**
 * Generates the full public URL for an R2 key.
 * If R2_PUBLIC_URL is configured (e.g., https://pub-xxx.r2.dev or a custom domain),
 * it returns the full CDN URL. Otherwise returns the relative key path with leading slash.
 * @param {string} key
 * @returns {string}
 */
function getPublicUrl(key) {
    if (!key) return '';
    const cleanKey = normalizeKey(key);
    const publicUrl = process.env.R2_PUBLIC_URL ? process.env.R2_PUBLIC_URL.replace(/\/+$/, '') : '';

    if (publicUrl) {
        return `${publicUrl}/${cleanKey}`;
    }

    return `/${cleanKey}`;
}

/**
 * Uploads a file buffer directly to Cloudflare R2.
 * @param {Buffer} buffer - File buffer to upload
 * @param {string} key - Destination key (e.g. 'uploads/capas/capa-123.webp')
 * @param {string} contentType - MIME type (e.g. 'image/webp')
 * @returns {Promise<string|null>} - Returns the public URL if uploaded, or null if R2 not configured
 */
async function uploadBuffer(buffer, key, contentType = 'image/webp') {
    const client = getR2Client();
    if (!client) {
        return null;
    }

    const cleanKey = normalizeKey(key);
    const command = new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME.trim(),
        Key: cleanKey,
        Body: buffer,
        ContentType: contentType,
    });

    await client.send(command);
    return getPublicUrl(cleanKey);
}

/**
 * Deletes a single object from Cloudflare R2.
 * @param {string} key - Object key to delete
 * @returns {Promise<boolean>}
 */
async function deleteObject(key) {
    const client = getR2Client();
    if (!client || !key) {
        return false;
    }

    const cleanKey = normalizeKey(key);
    try {
        const command = new DeleteObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME.trim(),
            Key: cleanKey,
        });
        await client.send(command);
        return true;
    } catch (err) {
        console.error(`[R2] Erro ao eliminar objeto ${cleanKey}:`, err.message);
        return false;
    }
}

/**
 * Deletes multiple objects from Cloudflare R2 in batch.
 * @param {string[]} keys - Array of object keys to delete
 * @returns {Promise<boolean>}
 */
async function deleteObjects(keys) {
    const client = getR2Client();
    if (!client || !Array.isArray(keys) || keys.length === 0) {
        return false;
    }

    const objects = keys
        .map(normalizeKey)
        .filter(Boolean)
        .map(k => ({ Key: k }));

    if (objects.length === 0) {
        return false;
    }

    try {
        const command = new DeleteObjectsCommand({
            Bucket: process.env.R2_BUCKET_NAME.trim(),
            Delete: {
                Objects: objects,
                Quiet: true,
            },
        });
        await client.send(command);
        return true;
    } catch (err) {
        console.error('[R2] Erro ao eliminar objetos em lote:', err.message);
        return false;
    }
}

/**
 * Checks if an object exists in Cloudflare R2.
 * @param {string} key - Object key to check
 * @returns {Promise<boolean>}
 */
async function objectExists(key) {
    const client = getR2Client();
    if (!client || !key) {
        return false;
    }

    const cleanKey = normalizeKey(key);
    try {
        const command = new HeadObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME.trim(),
            Key: cleanKey,
        });
        await client.send(command);
        return true;
    } catch (err) {
        if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) {
            return false;
        }
        console.error(`[R2] Erro ao verificar existência de ${cleanKey}:`, err.message);
        return false;
    }
}

module.exports = {
    isR2Configured,
    getR2Client,
    getPublicUrl,
    uploadBuffer,
    deleteObject,
    deleteObjects,
    objectExists,
    normalizeKey,
};
