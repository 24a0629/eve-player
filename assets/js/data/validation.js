export function validateV5Data(value){
  const errors=[];
  if(!value||typeof value!=="object"||Array.isArray(value))return ["root-not-object"];
  if(value.schemaVersion!==1)errors.push("unsupported-schema-version");
  if(!value.userData||typeof value.userData!=="object"||Array.isArray(value.userData))errors.push("user-data-not-object");
  if(value.userData?.tracks!==undefined&&!Array.isArray(value.userData.tracks)&&!Array.isArray(value.userData.tracks?.songs))errors.push("tracks-not-array");
  return errors;
}
