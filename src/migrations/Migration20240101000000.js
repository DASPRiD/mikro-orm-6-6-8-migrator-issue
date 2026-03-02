'use strict';

const { Migration } = require('@mikro-orm/migrations');

class Migration20240101000000 extends Migration {
    async up() {
        this.addSql(`create table if not exists "user" ("id" integer not null primary key autoincrement, "name" varchar(255) not null)`);
    }

    async down() {
        this.addSql(`drop table if exists "user"`);
    }
}

module.exports = { Migration20240101000000 };
