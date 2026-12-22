import { Paged } from "../config";
export interface MemberData{
    userId:string;
    displayName:string;
    email:string;
    phone:string;
    status:string;
    role:{
        id:string;
        name:string;
    };

    location:{
        id:string;
        code:string;
        name:string;
        type?:string;
    } | null;
    invitedAt:string;
    accessScope:string;
    // Returned by invite / status changes; the member list leaves them out.
    credentialsManaged?:boolean;
    mustChangePassword?:boolean;
    credentialsIssuedAt?:string | null;
}

/** POST /tenants/members/{userId}/credentials — the temporary password is shown once only. */
export interface MemberCredentials {
    userId:string;
    displayName:string;
    username:string;
    temporaryPassword:string;
    mustChangePassword:boolean;
    organisation:string;
    role:{ id:string; name:string };
    location:{ id:string; code:string; name:string; type?:string } | null;
    accessScope:string;
    issuedAt:string;
    issuedBy:{ id:string; name:string; email:string } | null;
}

export interface IssueMemberCredentialsResponse {
  data: MemberCredentials;
}

export type CredentialFormat = "PDF" | "TXT";
export interface CreateTenantMemberCredentials {

//   id: string;
//   code: string;
  displayName: string;
  email: string;
  phone?: string;
  roleId: string;
  locationId?: string;//location is basically the factories and showrooms combined so there would be a need to query the 2 different endpoints in their respective api classes
}

export interface CreateTenantMemberResponse {
  data: MemberData;
}

export interface TenantMemberListCredentials {
    q?:string;
    status?:string;
page: number;
  size: number;
}
export interface TenantMemberListResponse {
  data: Paged<MemberData>;
}

export interface TenantMemberStatusChangeCredentials {
    status:"ACTIVE"|"SUSPENDED";
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

export interface RoleListResponse {
  data: Role[];
}