-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NULL,
    `bio` TEXT NULL,
    `avatar` VARCHAR(500) NULL,
    `role` ENUM('user', 'admin', 'owner') NOT NULL DEFAULT 'user',
    `status` ENUM('active', 'banned') NOT NULL DEFAULT 'active',
    `password_hash` VARCHAR(255) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `sessions` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `token_hash` VARCHAR(255) NOT NULL,
    `user_agent` VARCHAR(500) NULL,
    `ip` VARCHAR(45) NULL,
    `device_label` VARCHAR(120) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `last_active_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expires_at` DATETIME(3) NOT NULL,
    `revoked` BOOLEAN NOT NULL DEFAULT false,
    UNIQUE INDEX `sessions_token_hash_key`(`token_hash`),
    INDEX `sessions_user_id_idx`(`user_id`),
    INDEX `sessions_expires_at_idx`(`expires_at`),
    INDEX `sessions_revoked_idx`(`revoked`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `genres` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `slug` VARCHAR(80) NOT NULL,
    UNIQUE INDEX `genres_name_key`(`name`),
    UNIQUE INDEX `genres_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `manga` (
    `id` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(200) NOT NULL,
    `title` VARCHAR(300) NOT NULL,
    `alt_titles` TEXT NULL,
    `cover` VARCHAR(500) NOT NULL,
    `banner` VARCHAR(500) NULL,
    `kind` ENUM('manga', 'manhwa', 'manhua', 'comic') NOT NULL DEFAULT 'manga',
    `status` ENUM('ongoing', 'completed', 'hiatus') NOT NULL DEFAULT 'ongoing',
    `author` VARCHAR(200) NOT NULL,
    `artist` VARCHAR(200) NULL,
    `year` INTEGER NOT NULL,
    `rating` DOUBLE NOT NULL DEFAULT 0,
    `follows` INTEGER NOT NULL DEFAULT 0,
    `views` INTEGER NOT NULL DEFAULT 0,
    `description` TEXT NOT NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `trending` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `uploaded_by_id` VARCHAR(191) NULL,
    UNIQUE INDEX `manga_slug_key`(`slug`),
    INDEX `manga_status_idx`(`status`),
    INDEX `manga_kind_idx`(`kind`),
    INDEX `manga_featured_idx`(`featured`),
    INDEX `manga_trending_idx`(`trending`),
    INDEX `manga_updated_at_idx`(`updated_at`),
    INDEX `manga_views_idx`(`views`),
    INDEX `manga_rating_idx`(`rating`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `chapters` (
    `id` VARCHAR(191) NOT NULL,
    `manga_id` VARCHAR(191) NOT NULL,
    `number` INTEGER NOT NULL,
    `title` VARCHAR(300) NOT NULL,
    `ad_gate` BOOLEAN NOT NULL DEFAULT false,
    `views` INTEGER NOT NULL DEFAULT 0,
    `published_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `uploaded_by_id` VARCHAR(191) NULL,
    UNIQUE INDEX `chapters_manga_id_number_key`(`manga_id`, `number`),
    INDEX `chapters_manga_id_idx`(`manga_id`),
    INDEX `chapters_published_at_idx`(`published_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `pages` (
    `id` VARCHAR(191) NOT NULL,
    `chapter_id` VARCHAR(191) NOT NULL,
    `page_number` INTEGER NOT NULL,
    `storage_key` VARCHAR(500) NOT NULL,
    `width` INTEGER NOT NULL,
    `height` INTEGER NOT NULL,
    `format` VARCHAR(10) NOT NULL,
    `byte_size` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `pages_chapter_id_page_number_key`(`chapter_id`, `page_number`),
    INDEX `pages_chapter_id_idx`(`chapter_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `manga_genres` (
    `manga_id` VARCHAR(191) NOT NULL,
    `genre_id` VARCHAR(191) NOT NULL,
    PRIMARY KEY (`manga_id`, `genre_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `bookmarks` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `manga_id` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `bookmarks_user_id_manga_id_key`(`user_id`, `manga_id`),
    INDEX `bookmarks_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `reading_history` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `manga_id` VARCHAR(191) NOT NULL,
    `chapter_id` VARCHAR(191) NOT NULL,
    `read_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `scroll_pct` DOUBLE NULL,
    UNIQUE INDEX `reading_history_user_id_chapter_id_key`(`user_id`, `chapter_id`),
    INDEX `reading_history_user_id_idx`(`user_id`),
    INDEX `reading_history_read_at_idx`(`read_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `chapter_unlocks` (
    `id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `chapter_id` VARCHAR(191) NOT NULL,
    `ad_id` VARCHAR(120) NULL,
    `unlocked_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `chapter_unlocks_user_id_chapter_id_key`(`user_id`, `chapter_id`),
    INDEX `chapter_unlocks_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `advertisements` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `subtitle` VARCHAR(500) NOT NULL,
    `href` VARCHAR(500) NOT NULL,
    `cta` VARCHAR(80) NOT NULL,
    `accent` VARCHAR(200) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `placement` ENUM('leaderboard', 'inline', 'reader') NOT NULL DEFAULT 'inline',
    `impressions` INTEGER NOT NULL DEFAULT 0,
    `clicks` INTEGER NOT NULL DEFAULT 0,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `advertisements_active_idx`(`active`),
    INDEX `advertisements_placement_idx`(`placement`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ad_impressions` (
    `id` VARCHAR(191) NOT NULL,
    `ad_id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NULL,
    `ip` VARCHAR(45) NULL,
    `impression_type` VARCHAR(20) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `ad_impressions_ad_id_idx`(`ad_id`),
    INDEX `ad_impressions_created_at_idx`(`created_at`),
    INDEX `ad_impressions_user_id_ad_id_impression_type_created_at_idx`(`user_id`, `ad_id`, `impression_type`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `sessions` ADD CONSTRAINT `sessions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `manga` ADD CONSTRAINT `manga_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `chapters` ADD CONSTRAINT `chapters_manga_id_fkey` FOREIGN KEY (`manga_id`) REFERENCES `manga`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chapters` ADD CONSTRAINT `chapters_uploaded_by_id_fkey` FOREIGN KEY (`uploaded_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `pages` ADD CONSTRAINT `pages_chapter_id_fkey` FOREIGN KEY (`chapter_id`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `manga_genres` ADD CONSTRAINT `manga_genres_manga_id_fkey` FOREIGN KEY (`manga_id`) REFERENCES `manga`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `manga_genres` ADD CONSTRAINT `manga_genres_genre_id_fkey` FOREIGN KEY (`genre_id`) REFERENCES `genres`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `bookmarks` ADD CONSTRAINT `bookmarks_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `bookmarks` ADD CONSTRAINT `bookmarks_manga_id_fkey` FOREIGN KEY (`manga_id`) REFERENCES `manga`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `reading_history` ADD CONSTRAINT `reading_history_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `reading_history` ADD CONSTRAINT `reading_history_manga_id_fkey` FOREIGN KEY (`manga_id`) REFERENCES `manga`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `reading_history` ADD CONSTRAINT `reading_history_chapter_id_fkey` FOREIGN KEY (`chapter_id`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chapter_unlocks` ADD CONSTRAINT `chapter_unlocks_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `chapter_unlocks` ADD CONSTRAINT `chapter_unlocks_chapter_id_fkey` FOREIGN KEY (`chapter_id`) REFERENCES `chapters`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ad_impressions` ADD CONSTRAINT `ad_impressions_ad_id_fkey` FOREIGN KEY (`ad_id`) REFERENCES `advertisements`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `ad_impressions` ADD CONSTRAINT `ad_impressions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
