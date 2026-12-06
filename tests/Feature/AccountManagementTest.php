<?php

use App\Models\User;

test('admin can view account management page', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    User::factory()->create([
        'name' => 'Zara Employee',
        'section' => 'LGOO',
    ]);

    $response = $this->actingAs($admin)->get(route('account-management.index'));

    $response->assertOk();
    $response->assertSee('Account Management');
});

test('employee cannot view account management page', function () {
    $employee = User::factory()->create([
        'role' => 'Employee',
    ]);

    $response = $this->actingAs($employee)->get(route('account-management.index'));

    $response->assertForbidden();
});

test('account management filters users by name and section', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    User::factory()->create([
        'name' => 'Albert One',
        'section' => 'LGOO',
    ]);

    User::factory()->create([
        'name' => 'Brian Two',
        'section' => 'LGPOPS',
    ]);

    $response = $this->actingAs($admin)->get(route('account-management.index', [
        'name' => 'Albert',
        'section' => 'LGOO',
    ]));

    $response->assertOk();
    $response->assertSee('Albert One');
    $response->assertDontSee('Brian Two');
});

test('admin can update user role', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    $targetUser = User::factory()->create([
        'role' => 'Employee',
    ]);

    $response = $this->actingAs($admin)->patch(route('account-management.update-role', $targetUser), [
        'role' => 'Admin',
    ]);

    $response->assertRedirect();
    expect($targetUser->fresh()->role)->toBe('Admin');
});

test('admin can update or clear a user nickname', function () {
    $admin = User::factory()->create(['role' => 'Admin']);
    $targetUser = User::factory()->create(['nickname' => null]);

    $this->actingAs($admin)
        ->patchJson("/account-management/{$targetUser->id}/nickname", ['nickname' => 'Sam'])
        ->assertOk()
        ->assertJsonPath('success', true);

    expect($targetUser->fresh()->nickname)->toBe('Sam');

    $this->patchJson("/account-management/{$targetUser->id}/nickname", ['nickname' => ''])
        ->assertOk();

    expect($targetUser->fresh()->nickname)->toBeNull();
});

test('account edit requires the admin password before applying changes', function () {
    $admin = User::factory()->create(['role' => 'Admin', 'password' => bcrypt('secret-pass')]);
    $targetUser = User::factory()->create(['role' => 'Employee', 'nickname' => null]);
    $url = "/account-management/{$targetUser->id}/account";
    $payload = [
        'first_name' => 'Sam',
        'last_name' => 'Cruz',
        'username' => 'samcruz',
        'email' => 'sam@example.com',
        'position' => 'Clerk',
        'nickname' => 'Sam',
        'section_id' => null,
        'role' => 'Technical Inspector',
    ];

    $this->actingAs($admin)
        ->patchJson($url, $payload + ['password' => 'wrong'])
        ->assertStatus(422)
        ->assertJsonValidationErrors('password');

    expect($targetUser->fresh()->nickname)->toBeNull();

    $this->patchJson($url, $payload + ['password' => 'secret-pass'])
        ->assertOk()
        ->assertJsonPath('success', true);

    expect($targetUser->fresh())
        ->nickname->toBe('Sam')
        ->email->toBe('sam@example.com')
        ->first_name->toBe('Sam')
        ->role->toBe('Technical Inspector');
});

test('admin password is verified before the edit form opens', function () {
    $admin = User::factory()->create(['role' => 'Admin', 'password' => bcrypt('secret-pass')]);

    $this->actingAs($admin)
        ->postJson(route('account-management.verify-password'), ['password' => 'wrong'])
        ->assertStatus(422)
        ->assertJsonValidationErrors('password');

    $this->postJson(route('account-management.verify-password'), ['password' => 'secret-pass'])
        ->assertOk();
});

test('cannot demote the only admin user', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    $response = $this->actingAs($admin)->patch(route('account-management.update-role', $admin), [
        'role' => 'Employee',
    ]);

    $response->assertSessionHasErrors('role');
    expect($admin->fresh()->role)->toBe('Admin');
});

test('can demote an admin user when more than one admin exists', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    $targetAdmin = User::factory()->create([
        'role' => 'Admin',
    ]);

    $response = $this->actingAs($admin)->patch(route('account-management.update-role', $targetAdmin), [
        'role' => 'Employee',
    ]);

    $response->assertRedirect();
    expect($targetAdmin->fresh()->role)->toBe('Employee');
});

test('admin can archive another user', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    $targetUser = User::factory()->create();

    $response = $this->actingAs($admin)->delete(route('account-management.destroy', $targetUser));

    $response->assertRedirect();
    $this->assertSoftDeleted('users', [
        'id' => $targetUser->id,
    ]);
});

test('admin can view the user archive and activate an archived account', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    $archivedUser = User::factory()->create([
        'role' => 'Employee',
    ]);
    $archivedUser->delete();

    $this->actingAs($admin)
        ->get(route('account-management.archive'))
        ->assertOk()
        ->assertSee($archivedUser->email);

    $response = $this->patch(route('account-management.restore', $archivedUser->id));

    $response->assertRedirect();
    expect($archivedUser->fresh())->not->toBeNull();
    $this->assertDatabaseHas('users', [
        'id' => $archivedUser->id,
        'deleted_at' => null,
    ]);
});

test('admin can permanently delete an archived account', function () {
    $admin = User::factory()->create([
        'role' => 'Admin',
    ]);

    $archivedUser = User::factory()->create([
        'role' => 'Employee',
    ]);
    $archivedUser->delete();

    $response = $this->actingAs($admin)->delete(
        route('account-management.force-delete', $archivedUser->id)
    );

    $response->assertRedirect();
    $this->assertDatabaseMissing('users', [
        'id' => $archivedUser->id,
    ]);
});

test('non-admin users cannot view or activate accounts from the archive', function () {
    $employee = User::factory()->create([
        'role' => 'Employee',
    ]);

    $archivedUser = User::factory()->create([
        'role' => 'Employee',
    ]);
    $archivedUser->delete();

    $this->actingAs($employee)
        ->get(route('account-management.archive'))
        ->assertForbidden();

    $this->patch(route('account-management.restore', $archivedUser->id))
        ->assertForbidden();
});
