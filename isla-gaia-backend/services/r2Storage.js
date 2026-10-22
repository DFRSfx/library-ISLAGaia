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
    const cleanKey = normalizeKey(key);
    if (!cleanKey) return '';

    const publicBase = process.env.R2_PUBLIC_URL ? process.env.R2_PUBLIC_URL.replace(/\/+$/, '') : '';
    if (publicBase) {
        return `${publicBase}/${cleanKey}`;
    }

    return `/${cleanKey}`;
}

/**
 * Uploads a buffer directly to Cloudflare R2.
 *
 * @param {Object} options
 * @param {string} options.key - The target key in the bucket (e.g. 'uploads/books/5/5-1.webp')
 * @param {Buffer} options.buffer - The binary data buffer to upload
 * @param {string} [options.contentType='image/webp'] - MIME type
 * @param {string} [options.cacheControl='public, max-age=31536000, immutable'] - Cache header
 * @returns {Promise<{ key: string, url: string }|null>}
 */
async function uploadBuffer({
    key,
    buffer,
    contentType = 'image/webp',
    cacheControl = 'public, max-age=31536000, immutable'
}) {
    if (!isR2Configured()) {
        return null;
    }

    const cleanKey = normalizeKey(key);
    const client = getR2Client();

    const command = new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME.trim(),
        Key: cleanKey,
        Body: buffer,
        ContentType: contentType,
        CacheControl: cacheControl,
    });

    await client.send(command);

    return {
        key: cleanKey,
        path: `/${cleanKey}`,
        url: getPublicUrl(cleanKey)
    };
}

/**
 * Deletes a single object from Cloudflare R2.
 * @param {string} key
 * @returns {Promise<boolean>}
 */
async function deleteObject(key) {
    if (!isR2Configured() || !key) {
        return false;
    }

    const cleanKey = normalizeKey(key);
    const client = getR2Client();

    try {
        await client.send(new DeleteObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME.trim(),
            Key: cleanKey,
        }));
        return true;
    } catch (error) {
        console.warn(`[R2] Warning: Failed to delete object ${cleanKey}:`, error.message);
        return false;
    }
}

/**
 * Deletes multiple objects from Cloudflare R2 in batch.
 * @param {string[]} keys
 * @returns {Promise<boolean>}
 */
async function deleteObjects(keys) {
    if (!isR2Configured() || !Array.isArray(keys) || keys.length === 0) {
        return false;
    }

    const cleanObjects = keys
        .map(normalizeKey)
        .filter(Boolean)
        .map(Key => ({ Key }));

    if (cleanObjects.length === 0) return false;

    const client = getR2Client();

    try {
        await client.send(new DeleteObjectsCommand({
            Bucket: process.env.R2_BUCKET_NAME.trim(),
            Delete: { Objects: cleanObjects, Quiet: true }
        }));
        return true;
    } catch (error) {
        console.warn('[R2] Warning: Failed to batch delete objects:', error.message);
        return false;
    }
}

/**
 * Checks if an object exists in Cloudflare R2 using HeadObject.
 * @param {string} key
 * @returns {Promise<boolean>}
 */
async function objectExists(key) {
    if (!isR2Configured() || !key) {
        return false;
    }

    const cleanKey = normalizeKey(key);
    const client = getR2Client();

    try {
        await client.send(new HeadObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME.trim(),
            Key: cleanKey,
        }));
        return true;
    } catch (error) {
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
    normalizeKey
};
