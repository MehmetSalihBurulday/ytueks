const COMMUNITY_ADMIN_ROLES = [
    'community_admin_kayak',
    'community_admin_kurek',
    'community_admin_buz_sporlari',
    'community_admin_parkour',
    'community_admin_wing_chun',
    'community_admin_yildiz_teker',
    'community_admin_flow_arts',
    'community_admin_genel'
];

const COMMUNITIES = [
    'Kayak',
    'Kürek',
    'Buz Sporları',
    'Parkour',
    'Wing Chun',
    'Yıldız Teker',
    'Flow Arts',
    'Genel'
];

const ROLE_TO_COMMUNITY = {
    'community_admin_kayak': 'Kayak',
    'community_admin_kurek': 'Kürek',
    'community_admin_buz_sporlari': 'Buz Sporları',
    'community_admin_parkour': 'Parkour',
    'community_admin_wing_chun': 'Wing Chun',
    'community_admin_yildiz_teker': 'Yıldız Teker',
    'community_admin_flow_arts': 'Flow Arts',
    'community_admin_genel': 'Genel'
};

const ROLE_LABELS = {
    member: 'Uye',
    editor: 'Editor',
    super_admin: 'Super Admin (YK)',
    community_admin_kayak: 'Topluluk Admini - Kayak',
    community_admin_kurek: 'Topluluk Admini - Kurek',
    community_admin_buz_sporlari: 'Topluluk Admini - Buz Sporlari',
    community_admin_parkour: 'Topluluk Admini - Parkour',
    community_admin_wing_chun: 'Topluluk Admini - Wing Chun',
    community_admin_yildiz_teker: 'Topluluk Admini - Yildiz Teker',
    community_admin_flow_arts: 'Topluluk Admini - Flow Arts',
    community_admin_genel: 'Topluluk Admini - Genel'
};

const ALLOWED_ROLES = ['member', 'editor', 'super_admin', ...COMMUNITY_ADMIN_ROLES];

function isSuperAdmin(user) {
    return user?.role === 'super_admin';
}

function isCommunityAdmin(user) {
    return COMMUNITY_ADMIN_ROLES.includes(user?.role);
}

function isAnyAdmin(user) {
    return isSuperAdmin(user) || isCommunityAdmin(user);
}

function isEditor(user) {
    return user?.role === 'editor';
}

function canApproveBlog(user) {
    return isAnyAdmin(user) || isEditor(user);
}

// Rol'den topluluk ismini çıkar
function getCommunityFromRole(role) {
    return ROLE_TO_COMMUNITY[role] || null;
}

// Kullanıcının belirli bir topluluğu yönetme yetkisi var mı?
function canManageCommunity(user, targetCommunity) {
    if (!user || !targetCommunity) return false;
    
    // Super admin her topluluğu yönetebilir
    if (isSuperAdmin(user)) return true;
    
    // Topluluk admini sadece kendi topluluğunu yönetebilir
    if (isCommunityAdmin(user)) {
        const userCommunity = getCommunityFromRole(user.role);
        return userCommunity === targetCommunity;
    }
    
    return false;
}

// Kullanıcının erişebileceği toplulukları döndür
function getAccessibleCommunities(user) {
    if (!user) return [];
    
    // Super admin tüm topluluklara erişebilir
    if (isSuperAdmin(user)) return COMMUNITIES;
    
    // Topluluk admini sadece kendi topluluğuna erişebilir
    if (isCommunityAdmin(user)) {
        const community = getCommunityFromRole(user.role);
        return community ? [community] : [];
    }
    
    return [];
}

module.exports = {
    COMMUNITY_ADMIN_ROLES,
    COMMUNITIES,
    ROLE_TO_COMMUNITY,
    ROLE_LABELS,
    ALLOWED_ROLES,
    isSuperAdmin,
    isCommunityAdmin,
    isAnyAdmin,
    isEditor,
    canApproveBlog,
    getCommunityFromRole,
    canManageCommunity,
    getAccessibleCommunities
};