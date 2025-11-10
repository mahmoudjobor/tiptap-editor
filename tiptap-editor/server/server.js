const express = require("express");
const cors = require("cors");
const http = require("http");
var fs = require("fs");
var Promise = require("promise");
var moment = require("moment-timezone");
var mysql = require("mysql");
const axios = require("axios");
const { log } = require("console");

require("dotenv").config();
const app = express();
const PORT = process.env.PORT || 3000;

var con = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "jdP3I0SEvBmvEMy",
  database: "mtp",
  multipleStatements: true,
  charset: "utf8mb4",
  connectTimeout: 60000,
  acquireTimeout: 60000,
  timeout: 60000,
  reconnect: true,
});
// Promisify MySQL queries
function queryDatabase(sql, params) {
  return new Promise((resolve, reject) => {
    con.query(sql, params, (error, results) => {
      if (error) reject(error);
      else resolve(results);
    });
  });
}

app.use(cors());
app.use(express.json());

// Simple API endpoint
app.get("/", (req, res) => {
  res.json({ message: "Hello from Node.js server!" });
});

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = require("socket.io")(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "DELETE", "UPDATE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
});

// Track project rooms
const projectRooms = new Map();

// Socket.IO connection handling
io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on("signup", (data) => {
    console.log("Signup data:", data);
    const ecode = Math.floor(100000 + Math.random() * 900000);
    queryDatabase("SELECT * FROM users WHERE email = ?", [data.email])
      .then(async (results) => {
        if (results.length > 0) {
          console.log("Email already exists:", results);
          return socket.emit("signup", {
            success: false,
            message: "Email already exists",
          });
        }
        var fullname = "";
        var institutionid = "";
        var institutionname = "";
        var institutionlogo = "";
        queryDatabase(
          "INSERT INTO users (role, firstname, lastname, email, password, ecode) VALUES (?, ?, ?, ?, ?, ?)",
          [
            data.role,
            data.firstname,
            data.lastname,
            data.email,
            data.password,
            ecode,
          ]
        )
          .then(async (result) => {
            if (data.role === "1") {
              const userDetailsQuery = `
                                INSERT INTO userstudent
                                (userid, fullname, institutionid, institutionname)
                                VALUES (?, ?, ?, ?)
                            `;
              await queryDatabase(userDetailsQuery, [
                result.insertId,
                `${data.firstname} ${data.lastname}`,
                data.institutionid,
                data.institutionname,
              ]);
              if (data.institutionid == "0") {
                institutionid = "";
                institutionname = data.institutionname;
                institutionlogo = "";
              } else {
                institutionid = data.institutionid;
                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const institutionResults = await queryDatabase(
                  institutionQuery,
                  [data.institutionid]
                );
                institutionname = institutionResults[0].fullname;
                institutionlogo = institutionResults[0].avatar;
              }
              fullname = `${data.firstname} ${data.lastname}`;
            } else if (data.role === "2") {
              const userDetailsQuery = `
                                INSERT INTO useradvisor
                                (userid, fullname, institutionid, institutionname)
                                VALUES (?, ?, ?, ?)
                            `;
              await queryDatabase(userDetailsQuery, [
                result.insertId,
                `${data.firstname} ${data.lastname}`,
                data.institutionid,
                data.institutionname,
              ]);
              if (data.institutionid == "0") {
                institutionid = "";
                institutionname = data.institutionname;
                institutionlogo = "";
              } else {
                institutionid = data.institutionid;
                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const institutionResults = await queryDatabase(
                  institutionQuery,
                  [data.institutionid]
                );
                institutionname = institutionResults[0].fullname;
                institutionlogo = institutionResults[0].avatar;
              }
              fullname = `${data.firstname} ${data.lastname}`;
            } else if (data.role === "3") {
              const userDetailsQuery = `
                                INSERT INTO userlab
                                (userid, fullname, institutionid, institutionname)
                                VALUES (?, ?, ?, ?)
                            `;
              await queryDatabase(userDetailsQuery, [
                result.insertId,
                `${data.labname}`,
                data.institutionid,
                data.institutionname,
              ]);
              if (data.institutionid == "0") {
                institutionid = "";
                institutionname = data.institutionid;
              } else {
                institutionid = data.institutionid;
                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const institutionResults = await queryDatabase(
                  institutionQuery,
                  [data.institutionid]
                );
                console.log(institutionResults);
                institutionname = institutionResults[0].fullname;
                institutionlogo = institutionResults[0].avatar;
              }
              fullname = `${data.labname}`;
            } else if (data.role === "4") {
              const userDetailsQuery = `
                                INSERT INTO userinstitution
                                (userid, fullname)
                                VALUES (?, ?)
                            `;
              await queryDatabase(userDetailsQuery, [
                result.insertId,
                `${data.institutionname}`,
              ]);
              institutionid = result.insertId;
              institutionname = data.institutionname;
              fullname = `${data.institutionname}`;
            }
            const roleQuery = `
                            SELECT
                            rolename
                            FROM
                            userroles
                            WHERE
                            id = ?
                        `;

            const roleResults = await queryDatabase(roleQuery, [data.role]);
            const rolename = roleResults[0].rolename;

            console.log("User registered successfully:", result);
            return socket.emit("signup", {
              success: true,
              message: "User registered successfully",
              userid: result.insertId,
              avatar: "",
              role: data.role,
              rolename: rolename,
              firstname: data.firstname,
              lastname: data.lastname,
              fullname: fullname,
              institutionid: institutionid,
              institutionname: institutionname,
              institutionlogo: institutionlogo,
              email: data.email,
            });
          })
          .catch((error) => {
            console.error("Error registering user:", error);
            return socket.emit("signup", {
              success: false,
              message: "Error registering user",
            });
          });
      })
      .catch((error) => {
        console.error("Error checking email:", error);
      })
      .finally(() => {});
  });

  socket.on("login", (data) => {
    console.log("Login data:", data);
    queryDatabase(
      `
            SELECT
            u.*,
            r.rolename as rolename
            FROM users u
            LEFT JOIN userroles r ON u.role = r.id
            WHERE email = ?`,
      [data.email]
    )
      .then(async (results) => {
        if (results.length > 0) {
          const user = results[0];
          if (user.password === data.password) {
            console.log("User logged in successfully:", results);
            const userDetails = [];
            let institutionid = "";
            let institutionname = "";
            let institutionlogo = "";
            let researchlabid = "";
            let researchlabname = "";
            let researchlablogo = "";
            if (user.role == "1") {
              const userDetailsQuery = `
                                SELECT
                                *
                                FROM
                                userstudent
                                WHERE
                                userid = ?
                            `;
              const userDetailsResult = await queryDatabase(userDetailsQuery, [
                user.id,
              ]);
              userDetails.push(userDetailsResult[0]);
              console.log("User details:", userDetails);

              if (userDetails[0].institutionid == "0") {
                institutionid = "";
                institutionname = userDetails[0].institutionname;
                institutionlogo = "";
              } else {
                institutionid = userDetails[0].institutionid;
                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const institutionResults = await queryDatabase(
                  institutionQuery,
                  [userDetails[0].institutionid]
                );
                institutionname = institutionResults[0].fullname;
                institutionlogo = institutionResults[0].avatar;
              }

              if (userDetails[0].researchlabid == "0") {
                researchlabid = "";
                researchlabname = userDetails[0].researchlabname;
                researchlablogo = "";
              } else {
                researchlabid = userDetails[0].researchlabid;
                const researchlabQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userlab ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const researchlabResults = await queryDatabase(
                  researchlabQuery,
                  [userDetails[0].researchlabid]
                );
                researchlabname = researchlabResults[0].fullname
                  ? researchlabResults[0].fullname
                  : "";
                researchlablogo = researchlabResults[0].avatar
                  ? researchlabResults[0].avatar
                  : "";
              }

              return socket.emit("login", {
                success: true,
                message: "User logged in successfully",
                userid: user.id,
                avatar: user.avatar,
                role: user.role,
                rolename: user.rolename,
                firstname: user.firstname,
                lastname: user.lastname,
                email: user.email,
                fullname: userDetails[0].fullname,
                mobile: userDetails[0].mobile,
                institutionid: institutionid,
                institutionname: institutionname,
                institutionlogo: institutionlogo,
                facultyid: userDetails[0].facultyid,
                facultyname: userDetails[0].facultyname,
                researchlabid: researchlabid,
                researchlabname: researchlabname,
                researchlablogo: researchlablogo,
                program: userDetails[0].program,
                advisorid: userDetails[0].advisorid,
                advisorname: userDetails[0].advisorname,
                advisoremail: userDetails[0].advisoremail,
                enrolldate: userDetails[0].enrolldate,
                graduationdate: userDetails[0].graduationdate,
                researchfield: userDetails[0].researchfield,
                degree: userDetails[0].degree,
                everify: userDetails[0].everify,
                issuspend: userDetails[0].issuspend,
              });
            } else if (user.role == "2") {
              const userDetailsQuery = `
                                    SELECT
                                    *
                                    FROM
                                    useradvisor
                                    WHERE
                                    userid = ?
                            `;
              const userDetailsResult = await queryDatabase(userDetailsQuery, [
                user.id,
              ]);
              userDetails.push(userDetailsResult[0]);
              console.log("User details:", userDetails);

              if (userDetails[0].institutionid == "0") {
                institutionid = "";
                institutionname = userDetails[0].institutionname;
                institutionlogo = "";
              } else {
                institutionid = userDetails[0].institutionid;
                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const institutionResults = await queryDatabase(
                  institutionQuery,
                  [userDetails[0].institutionid]
                );
                institutionname = institutionResults[0].fullname;
                institutionlogo = institutionResults[0].avatar;
              }

              if (
                userDetails[0].researchlabid == "0" ||
                userDetails[0].researchlabid == null
              ) {
                researchlabid = "";
                researchlabname = userDetails[0].researchlabname;
                researchlablogo = "";
              } else {
                researchlabid = userDetails[0].researchlabid;
                const researchlabQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userlab ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const researchlabResults = await queryDatabase(
                  researchlabQuery,
                  [userDetails[0].researchlabid]
                );
                console.log("researchlabResults", researchlabResults);
                researchlabname = researchlabResults[0].fullname
                  ? researchlabResults[0].fullname
                  : "";
                researchlablogo = researchlabResults[0].avatar
                  ? researchlabResults[0].avatar
                  : "";
              }

              return socket.emit("login", {
                success: true,
                message: "User logged in successfully",
                role: results[0].role,
                rolename: results[0].rolename,
                userid: results[0].id,
                firstname: results[0].firstname,
                lastname: results[0].lastname,
                email: results[0].email,
                title: results[0].title,
                fullname: userDetails[0].fullname,
                avatar: results[0].avatar,
                mobile: userDetails[0].mobile,
                institutionid: userDetails[0].institutionid,
                institutionname: institutionname,
                institutionlogo: institutionlogo,
                facultyid: userDetails[0].facultyid,
                facultyname: userDetails[0].facultyname,
                researchlabid: researchlabid,
                researchlabname: researchlabname,
                researchlablogo: researchlablogo,
                researchfield: userDetails[0].researchfield,
                degree: userDetails[0].degree,
                everify: userDetails[0].everify,
                issuspend: userDetails[0].issuspend,
              });
            } else if (user.role == "3") {
              const userDetailsQuery = `
                                SELECT
                                *
                                FROM
                                userlab
                                WHERE
                                userid = ?
                            `;
              const userDetailsResult = await queryDatabase(userDetailsQuery, [
                user.id,
              ]);
              userDetails.push(userDetailsResult[0]);
              console.log("User details:", userDetails);

              if (userDetails[0].institutionid == "0") {
                institutionid = "";
                institutionname = userDetails[0].institutionname;
                institutionlogo = "";
              } else {
                institutionid = userDetails[0].institutionid;
                const institutionQuery = `
                                    SELECT
                                    ins.fullname,
                                    ins.avatar
                                    FROM
                                    userinstitution ins
                                    WHERE
                                    ins.userid = ?
                                `;

                const institutionResults = await queryDatabase(
                  institutionQuery,
                  [userDetails[0].institutionid]
                );
                institutionname = institutionResults[0].fullname;
                institutionlogo = institutionResults[0].avatar;
              }

              return socket.emit("login", {
                success: true,
                message: "User logged in successfully",
                avatar: results[0].avatar,
                role: results[0].role,
                rolename: results[0].rolename,
                userid: results[0].id,
                firstname: results[0].firstname,
                lastname: results[0].lastname,
                email: results[0].email,
                fullname: userDetails[0].fullname,
                mobile: userDetails[0].mobile,
                website: userDetails[0].website,
                linkedin: userDetails[0].linkedin,
                institutionid: institutionid,
                institutionname: institutionname,
                institutionlogo: institutionlogo,
                facultyid: userDetails[0].facultyid,
                facultyname: userDetails[0].facultyname,
                affiliatedmembers: userDetails[0].affiliatedmembers,
                phdstudents: userDetails[0].phdstudents,
                researchfield: userDetails[0].researchfield,
                countryid: userDetails[0].countryid,
                cityid: userDetails[0].cityid,
                address: userDetails[0].address,
                everify: userDetails[0].everify,
                issuspend: userDetails[0].issuspend,
              });
            } else if (user.role == "4") {
              const userDetailsQuery = `
                                SELECT
                                *
                                FROM
                                userinstitution
                                WHERE
                                userid = ?
                            `;
              const userDetailsResult = await queryDatabase(userDetailsQuery, [
                user.id,
              ]);
              userDetails.push(userDetailsResult[0]);
              console.log("User details:", userDetails);
              return socket.emit("login", {
                success: true,
                message: "User logged in successfully",
                avatar: results[0].avatar,
                role: results[0].role,
                rolename: results[0].rolename,
                userid: results[0].id,
                firstname: results[0].firstname,
                lastname: results[0].lastname,
                email: results[0].email,
                institutiontype: results[0].institutiontype,
                fullname: userDetails[0].fullname,
                mobile: userDetails[0].mobile,
                numberofresearchlabs: userDetails[0].numberofresearchlabs,
                fulltimeprofessors: userDetails[0].fulltimeprofessors,
                parttimeprofessors: userDetails[0].parttimeprofessors,
                phdstudents: userDetails[0].phdstudents,
                mastersstudents: userDetails[0].mastersstudents,
                bachelorstudents: userDetails[0].bachelorstudents,
                numberoffaculty: userDetails[0].numberoffaculty,
                website: userDetails[0].website,
                linkedin: userDetails[0].linkedin,
                countryid: userDetails[0].countryid,
                cityid: userDetails[0].cityid,
                address: userDetails[0].address,
                everify: userDetails[0].everify,
                issuspend: userDetails[0].issuspend,
              });
            }
          } else {
            console.log("Invalid credentials");
            return socket.emit("login", {
              success: false,
              message: "Wrong password",
            });
          }
        } else {
          console.log("Invalid credentials");
          return socket.emit("login", {
            success: false,
            message: "Email not found",
          });
        }
      })
      .catch((error) => {
        console.error("Error logging in:", error);
        return socket.emit("login", {
          success: false,
          message: "Error logging in",
        });
      })
      .finally(() => {});
  });

  socket.on("updateinstitution", (data) => {
    queryDatabase(
      `UPDATE users SET
            firstname = ?, lastname = ? WHERE id = ?`,
      [data.firstname, data.lastname, data.id]
    )
      .then((results) => {
        queryDatabase(
          `UPDATE userinstitution SET
                    mobile = ?, fullname = ?, institutiontype = ?, website = ?, linkedin = ?,
                    numberofresearchlabs = ?, fulltimeprofessors = ?, parttimeprofessors = ?,
                    phdstudents = ?, mastersstudents = ?, bachelorstudents = ?, numberoffaculty = ?,
                    countryid = ?, cityid = ?, address = ?
                    WHERE userid = ?`,
          [
            data.mobile,
            data.fullname,
            data.institutiontype,
            data.website,
            data.linkedin,
            data.numberofresearchlabs,
            data.fulltimeprofessors,
            data.parttimeprofessors,
            data.phdstudents,
            data.mastersstudents,
            data.bachelorstudents,
            data.numberoffaculty,
            data.countryid,
            data.cityid,
            data.address,
            data.id,
          ]
        )
          .then((results) => {
            // console.log('Institution updated successfully',data.data);
            return socket.emit("updateinstitution", {
              success: true,
              message: "Institution updated successfully",
              data: data,
            });
          })
          .catch((error) => {
            console.error("Error updating institution:", error);
            return socket.emit("updateinstitution", {
              success: false,
              message: "Error updating institution",
              error: error.message,
            });
          });
      })
      .catch((error) => {
        console.error("Error updating institution:", error);
        return socket.emit("updateinstitution", {
          success: false,
          message: "Error updating institution",
          error: error.message,
        });
      });
  });

  socket.on("updatelab", (data) => {
    // console.log(data);
    queryDatabase(
      `UPDATE users SET
            firstname = ?, lastname = ? WHERE id = ?`,
      [data.firstname, data.lastname, data.id]
    )
      .then((results) => {
        queryDatabase(
          `UPDATE userlab SET
                    mobile = ?, fullname = ?, website = ?, linkedin = ?,
                    facultyname = ?,
                    affiliatedmembers = ?, phdstudents = ?, researchfield = ?,
                    countryid = ?, cityid = ?, address = ?
                    WHERE userid = ?`,
          [
            data.mobile,
            data.fullname,
            data.website,
            data.linkedin,
            data.facultyname,
            data.affiliatedmembers,
            data.phdstudents,
            data.researchfield,
            data.countryid,
            data.cityid,
            data.address,
            data.id,
          ]
        )
          .then((results) => {
            // console.log('Institution updated successfully',data.data);
            return socket.emit("labupdated", {
              success: true,
              message: "Laboratory updated successfully",
              data: data,
            });
          })
          .catch((error) => {
            console.error("Error updating laboratory:", error);
            return socket.emit("labupdated", {
              success: false,
              message: "Error updating laboratory",
              error: error.message,
            });
          });
      })
      .catch((error) => {
        console.error("Error updating laboratory:", error);
        return socket.emit("labupdated", {
          success: false,
          message: "Error updating laboratory",
          error: error.message,
        });
      });
  });

  socket.on("updateStudent", (data) => {
    // console.log(data);
    queryDatabase(
      `UPDATE users SET
            firstname = ?, lastname = ? WHERE id = ?`,
      [data.firstname, data.lastname, data.id]
    )
      .then((results) => {
        queryDatabase(
          `UPDATE userstudent SET
                    mobile = ?, fullname = ?, degree = ?,
                    facultyname = ?, researchfield = ?, researchlabid = ?, researchlabname = ?
                    WHERE userid = ?`,
          [
            data.mobile,
            data.firstname + " " + data.lastname,
            data.degree,
            data.facultyname,
            data.researchfield,
            data.researchlabid,
            data.researchlabname,
            data.id,
          ]
        )
          .then((results) => {
            // console.log('Institution updated successfully',data.data);
            return socket.emit("studentupdated", {
              success: true,
              message: "Student's profile updated successfully",
              data: data,
            });
          })
          .catch((error) => {
            console.error("Error updating institution:", error);
            return socket.emit("studentupdated", {
              success: false,
              message: "Error updating student",
              error: error.message,
            });
          });
      })
      .catch((error) => {
        console.error("Error updating institution:", error);
        return socket.emit("studentupdated", {
          success: false,
          message: "Error updating student",
          error: error.message,
        });
      });
  });

  socket.on("updateadvisor", (data) => {
    // console.log(data);
    queryDatabase(
      `UPDATE users SET
            firstname = ?, lastname = ? WHERE id = ?`,
      [data.firstname, data.lastname, data.id]
    )
      .then((results) => {
        queryDatabase(
          `UPDATE useradvisor SET
                    title = ?, mobile = ?, fullname = ?,
                    facultyname = ?, researchlabid = ?, researchlabname = ?, researchfield = ?
                    WHERE userid = ?`,
          [
            data.title,
            data.mobile,
            data.firstname + " " + data.lastname,
            data.facultyname,
            data.researchlabid,
            data.researchlabname,
            data.researchfield,
            data.id,
          ]
        )
          .then((results) => {
            // console.log('Institution updated successfully',data.data);
            socket.emit("advisorupdated", {
              success: true,
              message: "Advisor updated successfully",
              data: data,
            });
            socket.emit("advisorupdatedGeneral", {
              success: true,
              message: "Advisor updated successfully",
              data: data,
            });
          })
          .catch((error) => {
            console.error("Error updating institution:", error);
            return socket.emit("advisorupdated", {
              success: false,
              message: "Error updating institution",
              error: error.message,
            });
          });
      })
      .catch((error) => {
        console.error("Error updating institution:", error);
        return socket.emit("advisorupdated", {
          success: false,
          message: "Error updating institution",
          error: error.message,
        });
      });
  });

  socket.on("uploadUserAvatar", async (data) => {
    try {
      // console.log(data);
      await queryDatabase(
        `UPDATE users SET
                avatar = ?
                WHERE id = ?`,
        [data.avatar, data.userId]
      );

      if (data.role === "1") {
        await queryDatabase(
          `UPDATE userstudent SET
                    avatar = ?
                    WHERE userid = ?`,
          [data.avatar, data.userId]
        );
      } else if (data.role === "2") {
        await queryDatabase(
          `UPDATE useradvisor SET
                    avatar = ?
                    WHERE userid = ?`,
          [data.avatar, data.userId]
        );
      } else if (data.role === "3") {
        await queryDatabase(
          `UPDATE userlab SET
                    avatar = ?
                    WHERE userid = ?`,
          [data.avatar, data.userId]
        );
      } else if (data.role === "4") {
        await queryDatabase(
          `UPDATE userinstitution SET
                    avatar = ?
                    WHERE userid = ?`,
          [data.avatar, data.userId]
        );
      }

      socket.emit("userAvatarUploaded", {
        success: true,
        message: "Avatar updated successfully",
        data: {
          avatar: data.avatar,
          userId: data.userId,
        },
      });

      socket.emit("userHeaderAvatarUploaded", {
        success: true,
        message: "Avatar updated successfully",
        data: {
          avatar: data.avatar,
          userId: data.userId,
        },
      });
      socket.emit("userGeneralAvatarUploaded", {
        success: true,
        message: "Avatar updated successfully",
        data: {
          avatar: data.avatar,
          userId: data.userId,
        },
      });
    } catch (error) {
      console.error("Error uploading avatar:", error);
      socket.emit("userAvatarUploaded", {
        success: false,
        message: "Error uploading avatar",
        error: error.message,
      });
    }
  });

  socket.on("institutions", () => {
    queryDatabase("SELECT userid,fullname FROM userinstitution")
      .then((results) => {
        return socket.emit("institutions", results);
      })
      .catch((error) => {
        console.error("Error getting institutions:", error);
        return socket.emit("institutions", []);
      });
  });

  socket.on("getlabs", () => {
    queryDatabase("SELECT userid,fullname FROM userlab")
      .then((results) => {
        // console.log("results",results);
        return socket.emit("labslist", results);
      })
      .catch((error) => {
        console.error("Error getting labs:", error);
        return socket.emit("labslist", []);
      });
  });

  socket.on("getinstitutionlabs", (data) => {
    const { institutionid } = data;
    queryDatabase(
      `
            SELECT 
                ul.userid,
                ul.fullname,
                ul.avatar,
                COUNT(DISTINCT us.id) AS studentcount,
                COUNT(DISTINCT ua.id) AS advisorcount,
                (
                    SELECT COUNT(DISTINCT p.id)
                    FROM userprojects p
                    WHERE p.studentid IN (
                        SELECT us.userid
                        FROM userstudent us
                        WHERE us.researchlabid = ul.userid
                    )
                ) AS projectcount


            FROM userlab ul
            INNER JOIN userstudent us ON ul.userid = us.researchlabid
            INNER JOIN useradvisor ua ON ul.userid = ua.researchlabid
            where ul.institutionid = ?`,
      [institutionid]
    )
      .then((results) => {
        // console.log("results",results);
        return socket.emit("institutionlabslist", results);
      })
      .catch((error) => {
        console.error("Error getting labs:", error);
        return socket.emit("institutionlabslist", []);
      });
  });

  socket.on("getinstitutionadvisors", (data) => {
    const { institutionid } = data;
    queryDatabase(
      `
            SELECT 
                ua.userid,
                ua.fullname,
                ua.avatar,
                COUNT(DISTINCT up.id) AS projectcount,
                COUNT(DISTINCT us.id) AS subprojectcount,
                COUNT(DISTINCT CASE WHEN up.advisorid = ua.userid OR us.advisorid = ua.userid THEN up.id END) AS studentcount
            FROM useradvisor ua
            LEFT JOIN projectadvisors up ON ua.userid = up.advisorid
            LEFT JOIN projectsubadvisors us ON ua.userid = us.advisorid
            WHERE ua.institutionid = ?
            GROUP BY ua.userid, ua.fullname, ua.avatar`,
      [institutionid]
    )
      .then((results) => {
        // console.log("results",results);
        return socket.emit("institutionadvisorslist", results);
      })
      .catch((error) => {
        console.error("Error getting advisors:", error);
        return socket.emit("institutionadvisorslist", []);
      });
  });

  socket.on("getinstitutionstudents", (data) => {
    const { institutionid } = data;
    queryDatabase(
      `
            SELECT
                us.userid,
                us.fullname,
                us.avatar,
                COUNT(DISTINCT up.id) AS projectcount,
                (
                    SELECT JSON_ARRAYAGG(JSON_OBJECT(
                        'id', p.id,
                        'projecttype', p.projecttype,
                        'projecttypename', pt.name,
                        'progressvalue', p.progressvalue
                    ))
                    FROM userprojects p
                    INNER JOIN projecttypes pt ON p.projecttype = pt.id
                    WHERE p.studentid = us.userid
                ) AS projects
            FROM userstudent us
            LEFT JOIN userprojects up ON up.studentid = us.userid
            WHERE us.institutionid = ?
            GROUP BY us.userid, us.fullname, us.avatar`,
      [institutionid]
    )
      .then((results) => {
        // console.log("results",results);
        const processedResults = results.map((student) => ({
          ...student,
          projects: student.projects ? JSON.parse(student.projects) : [],
        }));
        return socket.emit("institutionstudentslist", processedResults);
      })
      .catch((error) => {
        console.error("Error getting students:", error);
        return socket.emit("institutionstudentslist", []);
      });
  });

  // socket.on('getlabadvisors', (data) => {
  //     const { labid } = data;
  //     queryDatabase(`
  //         SELECT
  //             ua.userid,
  //             ua.fullname,
  //             ua.avatar,
  //             COUNT(DISTINCT up.id) AS projectcount,
  //             COUNT(DISTINCT us.id) AS subprojectcount,
  //             COUNT(DISTINCT CASE WHEN up.advisorid = ua.userid OR us.advisorid = ua.userid THEN up.id END) AS studentcount,

  //         FROM useradvisor ua
  //         LEFT JOIN projectadvisors up ON ua.userid = up.advisorid
  //         LEFT JOIN projectsubadvisors us ON ua.userid = us.advisorid
  //         where ua.researchlabid = ?
  //         GROUP BY ua.userid, ua.fullname, ua.avatar`, [labid])
  //         .then((results) => {
  //             console.log("results getlabadvisors",results);
  //             return socket.emit('labadvisorslist', results);
  //         })
  //         .catch((error) => {
  //             console.error('Error getting advisors:', error);
  //             return socket.emit('labadvisorslist', []);
  //         });
  // });

  socket.on("getlabadvisors", (data) => {
    const { labid } = data;
    queryDatabase(
      `
            SELECT 
                ua.userid,
                ua.fullname,
                ua.avatar,
                COUNT(DISTINCT up.id) AS projectcount,
                COUNT(DISTINCT us.id) AS subprojectcount,
                COUNT(DISTINCT CASE WHEN up.advisorid = ua.userid OR us.advisorid = ua.userid THEN up.id END) AS studentcount
            FROM useradvisor ua
            LEFT JOIN projectadvisors up ON ua.userid = up.advisorid
            LEFT JOIN projectsubadvisors us ON ua.userid = us.advisorid
            WHERE ua.researchlabid = ?
            GROUP BY ua.userid, ua.fullname, ua.avatar`,
      [labid]
    )
      .then((results) => {
        console.log("results getlabadvisors", results);
        return socket.emit("labadvisorslist", results);
      })
      .catch((error) => {
        console.error("Error getting advisors:", error);
        return socket.emit("labadvisorslist", []);
      });
  });

  socket.on("getlabstudents", (data) => {
    const { labid } = data;
    queryDatabase(
      `
            SELECT
                us.userid,
                us.fullname,
                us.avatar,
                COUNT(DISTINCT up.id) AS projectcount,
                (
                    SELECT JSON_ARRAYAGG(JSON_OBJECT(
                        'id', p.id,
                        'projecttype', p.projecttype,
                        'projecttypename', pt.name,
                        'progressvalue', p.progressvalue
                    ))
                    FROM userprojects p
                    INNER JOIN projecttypes pt ON p.projecttype = pt.id
                    WHERE p.studentid = us.userid
                ) AS projects
            FROM userstudent us
            LEFT JOIN userprojects up ON up.studentid = us.userid
            WHERE us.researchlabid = ?
            GROUP BY us.userid, us.fullname, us.avatar`,
      [labid]
    )
      .then((results) => {
        // Process the results to parse the JSON projects
        const processedResults = results.map((student) => ({
          ...student,
          projects: student.projects ? JSON.parse(student.projects) : [],
        }));
        console.log("results", processedResults);
        return socket.emit("labstudentslist", processedResults);
      })
      .catch((error) => {
        console.error("Error getting students:", error);
        return socket.emit("labstudentslist", []);
      });
  });

  socket.on("getadvisorstudents", async (data) => {
    const { advisorid } = data;
    console.log("Fetching projects for advisor:", advisorid);

    try {
      const results = await queryDatabase(
        `
                SELECT DISTINCT
                COALESCE(us.userid, u.id) AS userid,
                COALESCE(us.fullname, '') AS fullname,
                COALESCE(u.avatar, '') AS avatar,
                COUNT(DISTINCT up.id) AS projectcount,
                (
                    SELECT JSON_ARRAYAGG(JSON_OBJECT(
                        'id', p.id,
                        'projecttype', p.projecttype,
                        'projecttypename', pt.name,
                        'progressvalue', p.progressvalue
                    ))
                    FROM userprojects p
                    INNER JOIN projecttypes pt ON p.projecttype = pt.id
                    WHERE p.studentid = us.userid
                    OR p.studentid = u.id
                ) AS projects
            FROM userprojects up
            LEFT JOIN userstudent us ON up.studentid = us.userid
            LEFT JOIN users u ON up.studentid = u.id
            WHERE up.studentid != '0'
            AND (
                EXISTS (
                    SELECT 1 FROM projectadvisors pa
                    WHERE pa.projectid = up.id AND pa.advisorid = ?
                ) OR EXISTS (
                    SELECT 1 FROM projectsubadvisors psa
                    WHERE psa.projectid = up.id AND psa.advisorid = ?
                )
            )
            GROUP BY us.userid, u.id, us.fullname, u.avatar
            ORDER BY fullname ASC
            `,
        [advisorid, advisorid]
      );

      const students = results
        .filter((student) => student.userid)
        .map((student) => ({
          userid: student.userid,
          fullname: student.fullname,
          avatar: student.avatar,
          projects: JSON.parse(student.projects),
          projectcount: student.projectcount,
          progressvalue: student.progressvalue,
        }));

      console.log("students found:", students);
      socket.emit("advisorstudentslist", students);
    } catch (error) {
      console.error("Error fetching advisor projects:", error);
      socket.emit("error", {
        message: "Failed to fetch advisor projects",
        details: error.message,
      });
    }
  });

  socket.on("institutionByID", (data) => {
    const { institutionid } = data;
    console.log("institutionid", institutionid);
    queryDatabase(
      "SELECT userid,fullname,avatar FROM userinstitution where userid = ?",
      [institutionid]
    )
      .then((results) => {
        console.log("results institution", results);
        return socket.emit("institutionByID", results);
      })
      .catch((error) => {
        console.error("Error getting institutions:", error);
        return socket.emit("institutionByID", []);
      });
  });

  socket.on("labByID", (data) => {
    const { labid } = data;
    console.log("labid", labid);
    queryDatabase(
      "SELECT userid,fullname,avatar FROM userlab where userid = ?",
      [labid]
    )
      .then((results) => {
        console.log("results lab", results);
        return socket.emit("labslist", results);
      })
      .catch((error) => {
        console.error("Error getting labs:", error);
        return socket.emit("labslist", []);
      });
  });

  socket.on("getinstitutionStats", (data) => {
    const { institutionid } = data;
    console.log("institutionid", institutionid);
    queryDatabase(
      `
            SELECT
                ins.userid,
                COUNT(DISTINCT adv.id) AS countAdvisors,
                COUNT(DISTINCT stud.id) AS countStudents,
                COUNT(DISTINCT lab.id) AS countLabs
            FROM
                userinstitution ins
            LEFT JOIN
                useradvisor adv ON ins.userid = adv.institutionid
            LEFT JOIN
                userstudent stud ON ins.userid = stud.institutionid
            LEFT JOIN
                userlab lab ON ins.userid = lab.institutionid
            WHERE
                ins.userid = ?
            GROUP BY
                ins.userid`,
      [institutionid]
    )
      .then((results) => {
        console.log("results INSTITUTION", results);
        return socket.emit("institutionStatsByID", results);
      })
      .catch((error) => {
        console.error("Error getting institutions:", error);
        return socket.emit("institutionStatsByID", []);
      });
  });

  socket.on("getlabStats", (data) => {
    const { labid } = data;
    console.log("labid", labid);
    queryDatabase(
      `
            SELECT
                lab.userid,
                COUNT(DISTINCT adv.id) AS countAdvisors,
                COUNT(DISTINCT stud.id) AS countStudents
            FROM
                userlab lab
            LEFT JOIN
                useradvisor adv ON lab.userid = adv.researchlabid
            LEFT JOIN
                userstudent stud ON lab.userid = stud.researchlabid
            WHERE
                lab.userid = ?`,
      [labid]
    )
      .then((results) => {
        console.log("results LABBBBBBB", results);
        return socket.emit("labStatsByID", results);
      })
      .catch((error) => {
        console.error("Error getting institutions:", error);
        return socket.emit("labStatsByID", []);
      });
  });

  socket.on("getadvisors", () => {
    queryDatabase(`SELECT
            ad.userid,
            ad.fullname,
            ad.avatar,
            us.email
            FROM useradvisor ad
            LEFT JOIN users us ON ad.userid = us.id`)
      .then((results) => {
        console.log("advisors listttttt", results);
        return socket.emit("advisorslist", results);
      })
      .catch((error) => {
        console.error("Error getting advisors:", error);
        return socket.emit("advisorslist", []);
      });
  });

  socket.on("getResearchlabByUserId", (data) => {
    const { labid } = data;
    console.log("labid", labid);
    if (labid) {
      queryDatabase(
        `SELECT
                ul.fullname,
                ul.avatar
                FROM userlab ul
                WHERE ul.userid = ?`,
        [labid]
      )
        .then((results) => {
          if (results.length > 0) {
            console.log("results11111", results);
            const { fullname, avatar } = results[0];
            socket.emit("researchlabdetails", { fullname, avatar });
            socket.emit("researchlabdetailsGeneral", { fullname, avatar });
          } else {
            socket.emit("researchlabdetails", { fullname: "", avatar: "" });
            socket.emit("researchlabdetailsGeneral", {
              fullname: "",
              avatar: "",
            });
          }
        })
        .catch((error) => {
          console.error("Error getting researchlab:", error);
          return socket.emit("researchlab", { fullname: "", avatar: "" });
        });
    }
  });

  socket.on("getadvisortitles", () => {
    queryDatabase("SELECT id,title FROM advisortitles")
      .then((results) => {
        // console.log("advisortitles",results);
        return socket.emit("advisortitleslist", results);
      })
      .catch((error) => {
        console.error("Error getting labs:", error);
        return socket.emit("advisortitleslist", []);
      });
  });

  socket.on("getProjectTypes", (data) => {
    const { degree } = data;
    console.log("degree", degree);
    queryDatabase(
      "SELECT id,name,shortname FROM projecttypes WHERE degreeid = ?",
      [degree]
    )
      .then((results) => {
        console.log("projecttypes", results);
        return socket.emit("projecttypeslist", results);
      })
      .catch((error) => {
        console.error("Error getting project types:", error);
        return socket.emit("projecttypeslist", []);
      });
  });

  socket.on("getSubProjectTypes", (data) => {
    const { projecttype } = data;
    console.log("projecttype", projecttype);
    queryDatabase(
      "SELECT id,name FROM projectsubtypes WHERE projecttypeid = ?",
      [projecttype]
    )
      .then((results) => {
        console.log("projectsubtypes", results);
        return socket.emit("projectsubtypeslist", results);
      })
      .catch((error) => {
        console.error("Error getting project subtypes:", error);
        return socket.emit("projectsubtypeslist", []);
      });
  });
  socket.on("getProjectTypeName", (data) => {
    const { projecttype } = data;
    console.log("projecttype1111111111111111111111111111", projecttype);
    queryDatabase("SELECT name FROM projecttypes WHERE id = ?", [projecttype])
      .then((results) => {
        console.log("projecttypes", results);
        return socket.emit("projecttypename", results);
      })
      .catch((error) => {
        console.error("Error getting project types:", error);
        return socket.emit("projecttypename", []);
      });
  });

  socket.on("getinstitutionProjects", async (data) => {
    const { myid } = data;
    console.log("userid", myid);

    try {
      // 1. Fetch projects with advisor info (if exists)
      const results = await queryDatabase(
        `
                SELECT p.*,
                COALESCE(pt.name, '') AS projecttypename,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN up.studentid != '0' THEN
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', COALESCE(us.fullname, ''),
                                    'email', COALESCE(u.email, ''),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', us.fullname,
                                    'email', u.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM userprojects up
                    LEFT JOIN userstudent us ON up.studentid = us.userid
                    LEFT JOIN users u ON up.studentid = u.id
                    WHERE up.id = p.id
                ) AS student,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN pa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN psa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                INNER JOIN userstudent us ON p.studentid = us.userid
                WHERE us.institutionid = ?
                ORDER BY pt.id ASC, p.id DESC
            `,
        [myid]
      );

      console.log("resultsssssssssssssssssssssssssssssss11111", results);
      if (results.length > 0) {
        results.forEach((project) => {
          project.advisors = project.advisors
            ? JSON.parse(project.advisors)
            : [];
          project.subadvisors = project.subadvisors
            ? JSON.parse(project.subadvisors)
            : [];
          project.student = project.student ? JSON.parse(project.student) : [];
        });
      }
      socket.emit("institutionprojectslist", results);
    } catch (error) {
      console.error("Error fetching student projects:", error);
      socket.emit("institutionprojectslist", []);
    }
  });

  socket.on("getlabProjects", async (data) => {
    const { myid } = data;
    console.log("userid", myid);

    try {
      // 1. Fetch projects with advisor info (if exists)
      const results = await queryDatabase(
        `
                SELECT p.*,
                COALESCE(pt.name, '') AS projecttypename,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN up.studentid != '0' THEN
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', COALESCE(us.fullname, ''),
                                    'email', COALESCE(u.email, ''),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', us.fullname,
                                    'email', u.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM userprojects up
                    LEFT JOIN userstudent us ON up.studentid = us.userid
                    LEFT JOIN users u ON up.studentid = u.id
                    WHERE up.id = p.id
                ) AS student,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN pa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN psa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                INNER JOIN userstudent us ON p.studentid = us.userid
                WHERE us.researchlabid = ?
                AND p.degree = ?
                ORDER BY pt.id asc, p.id DESC
            `,
        [myid, "2"]
      );

      console.log("resultsssssssssssssssssssssssssssssss11111", results);
      if (results.length > 0) {
        results.forEach((project) => {
          project.advisors = project.advisors
            ? JSON.parse(project.advisors)
            : [];
          project.subadvisors = project.subadvisors
            ? JSON.parse(project.subadvisors)
            : [];
          project.student = project.student ? JSON.parse(project.student) : [];
        });
      }
      socket.emit("labprojectslist", results);
    } catch (error) {
      console.error("Error fetching student projects:", error);
      socket.emit("labprojectslist", []);
    }
  });

  socket.on("getadvisorProjects", async (data) => {
    const { userid } = data;
    console.log("Fetching projects for advisor:", userid);

    try {
      const results = await queryDatabase(
        `
                SELECT DISTINCT p.*,
                COALESCE(pt.name, '') AS projecttypename,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN up.studentid != '0' THEN
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', COALESCE(us.fullname, ''),
                                    'email', COALESCE(u.email, ''),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', us.fullname,
                                    'email', u.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM userprojects up
                    LEFT JOIN userstudent us ON up.studentid = us.userid
                    LEFT JOIN users u ON up.studentid = u.id
                    WHERE up.id = p.id
                ) AS student,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN pa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN psa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                WHERE EXISTS (
                    SELECT 1 FROM projectadvisors pa
                    WHERE pa.projectid = p.id AND pa.advisorid = ?
                ) OR EXISTS (
                    SELECT 1 FROM projectsubadvisors psa
                    WHERE psa.projectid = p.id AND psa.advisorid = ?
                )
                ORDER BY pt.id asc, p.id DESC
            `,
        [userid, userid]
      );

      if (results.length > 0) {
        results.forEach((project) => {
          project.advisors = project.advisors
            ? JSON.parse(project.advisors)
            : [];
          project.subadvisors = project.subadvisors
            ? JSON.parse(project.subadvisors)
            : [];
          project.student = project.student ? JSON.parse(project.student) : [];
        });
      }

      console.log("Projects found:", results);
      socket.emit("advisorprojectslist", results);
    } catch (error) {
      console.error("Error fetching advisor projects:", error);
      socket.emit("error", {
        message: "Failed to fetch advisor projects",
        details: error.message,
      });
    }
  });

  socket.on("getStudentProjects", async (data) => {
    const { userid } = data;
    // console.log("userid", userid);

    try {
      // 1. Fetch projects with advisor info (if exists)
      const results = await queryDatabase(
        `
                SELECT p.*,
                COALESCE(pt.name, '') AS projecttypename,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN up.studentid != '0' THEN
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', COALESCE(us.fullname, ''),
                                    'email', COALESCE(u.email, ''),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'studentid', up.studentid,
                                    'fullname', us.fullname,
                                    'email', u.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM userprojects up
                    LEFT JOIN userstudent us ON up.studentid = us.userid
                    LEFT JOIN users u ON up.studentid = u.id
                    WHERE up.id = p.id
                ) AS student,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN pa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN psa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
                FROM userprojects p
                LEFT JOIN projecttypes pt ON p.projecttype = pt.id
                WHERE p.studentid = ? order by pt.id asc, p.id desc
            `,
        [userid]
      );

      console.log("resultsssssssssssssssssssssssssssssss", results);
      if (results.length > 0) {
        results.forEach((project) => {
          project.student = project.student ? JSON.parse(project.student) : [];
          project.advisors = project.advisors
            ? JSON.parse(project.advisors)
            : [];
          project.subadvisors = project.subadvisors
            ? JSON.parse(project.subadvisors)
            : [];
        });
      }
      socket.emit("studentprojectslist", results);
    } catch (error) {
      console.error("Error fetching student projects:", error);
      socket.emit("studentprojectslist", []);
    }
  });

  socket.on("getProjectDetailsById", async (data) => {
    const { projectId } = data;
    console.log("projectid1", projectId);

    try {
      // 1. Fetch projects with advisor info (if exists)
      const results = await queryDatabase(
        `
                SELECT p.*,
                    COALESCE(ad.fullname, '') AS advisorname,
                    COALESCE(ad.avatar, '') AS advisorimage,
                    COALESCE(ad.userid, '') AS advisorid
                FROM userprojects p
                LEFT JOIN useradvisor ad ON p.advisorid = ad.userid
                WHERE p.id = ?
            `,
        [projectId]
      );

      // 2. Extract and clean subadvisor IDs (handle commas, spaces, nulls)
      const allSubadvisorIds = results
        .filter((p) => p.subadvisorid) // Only projects with subadvisorid
        .map(
          (p) =>
            p.subadvisorid
              .split(",") // Split into array
              .map((id) => id.trim()) // Trim whitespace
              .filter((id) => id !== "") // Remove empty strings
        )
        .flat(); // Flatten into single array

      // 3. Fetch subadvisors in a single query (if any exist)
      let subadvisorMap = new Map();
      if (allSubadvisorIds.length > 0) {
        // Use parameterized query to avoid SQL injection
        const placeholders = allSubadvisorIds.map(() => "?").join(",");
        const subadvisorsResult = await queryDatabase(
          `
                    SELECT userid, fullname, avatar
                    FROM useradvisor
                    WHERE userid IN (${placeholders})
                `,
          allSubadvisorIds
        );

        // Create a Map for O(1) lookups
        subadvisorsResult.forEach((subadvisor) => {
          subadvisorMap.set(String(subadvisor.userid), {
            // Ensure ID is a string
            id: subadvisor.userid,
            name: subadvisor.fullname,
            image: subadvisor.avatar,
          });
        });
      }

      // 4. Process each project
      const processedResults = results.map((project) => {
        // Format advisor
        const advisor = {
          name: project.advisorname,
          image: project.advisorimage,
          id: project.advisorid,
        };

        // Format subadvisors (only if subadvisorid exists and is valid)
        let subadvisors = [];
        if (project.subadvisorid) {
          subadvisors = project.subadvisorid
            .split(",")
            .map((id) => id.trim())
            .filter((id) => id !== "")
            .map((id) => subadvisorMap.get(id)) // Lookup in Map
            .filter(Boolean); // Remove undefined entries
        }

        return {
          ...project, // Original fields
          advisor,
          subadvisors,
        };
      });

      socket.emit("projectdetails", processedResults[0]);
    } catch (error) {
      console.error("Error fetching student projects:", error);
      socket.emit("projectdetails", []);
    }
  });

  socket.on("getprojectdetails", (data) => {
    const { projectId } = data;
    console.log("projectid2", projectId);

    queryDatabase(
      `
            SELECT
                p.*,
                COALESCE(ps.researchlabid, '') AS studentresearchlabid,
                COALESCE(ps.institutionid, '') AS studentinstitutionid,
                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN pa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', COALESCE(ua.fullname, pa.fullname),
                                    'email', COALESCE(u.email, pa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', pa.advisorid,
                                    'fullname', pa.fullname,
                                    'email', pa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectadvisors pa
                    LEFT JOIN useradvisor ua ON pa.advisorid = ua.userid AND pa.advisorid != '0'
                    LEFT JOIN users u ON pa.advisorid = u.id
                    WHERE pa.projectid = p.id
                ) AS advisors,

                (
                    SELECT JSON_ARRAYAGG(
                        CASE
                            WHEN psa.advisorid != '0' THEN
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', COALESCE(ua.fullname, psa.fullname),
                                    'email', COALESCE(u.email, psa.email),
                                    'avatar', u.avatar
                                )
                            ELSE
                                JSON_OBJECT(
                                    'advisorid', psa.advisorid,
                                    'fullname', psa.fullname,
                                    'email', psa.email,
                                    'avatar', ''
                                )
                        END
                    )
                    FROM projectsubadvisors psa
                    LEFT JOIN useradvisor ua ON psa.advisorid = ua.userid AND psa.advisorid != '0'
                    LEFT JOIN users u ON psa.advisorid = u.id
                    WHERE psa.projectid = p.id
                ) AS subadvisors
            FROM
                userprojects p
                LEFT JOIN userstudent ps ON p.studentid = ps.userid
            WHERE
                p.id = ?`,
      [projectId]
    )
      .then((results) => {
        // Parse the JSON strings to actual arrays
        results[0].advisors = results[0].advisors
          ? JSON.parse(results[0].advisors)
          : [];
        results[0].subadvisors = results[0].subadvisors
          ? JSON.parse(results[0].subadvisors)
          : [];
        console.log("project details", results);
        socket.emit("projectdetails", results[0]); // Uncommented this line
      })
      .catch((error) => {
        console.error("Error fetching project details:", error);
        socket.emit("projectdetails", {
          error: "Failed to fetch project details",
        });
      });
  });

  socket.on("getprojectchapters", (data) => {
    const { projectId } = data;
    console.log("projectid3", projectId);

    queryDatabase(`SELECT * FROM userprojectchapters WHERE projectid = ?`, [
      projectId,
    ])
      .then((results) => {
        console.log("chapters fetched successfully:", results);
        socket.emit("projectchapters", results);
      })
      .catch((error) => {
        console.error("Error fetching chapters:", error);
      });
  });

  socket.on("getprojectchaptersafterdelete", (data) => {
    const { projectId, chapterid } = data;
    console.log("projectid3", projectId);

    queryDatabase(`SELECT * FROM userprojectchapters WHERE projectid = ?`, [
      projectId,
    ])
      .then((results) => {
        console.log("chapters fetched successfully:", results);
        io.to(`Project-${projectId}`).emit(
          "projectchaptersafterdelete",
          results
        );
        io.to(`Chapter-${chapterid}`).emit(
          "projectchaptersafterdeleteChapterusers",
          results
        );
      })
      .catch((error) => {
        console.error("Error fetching chapters:", error);
      });
  });

  socket.on("getprojectchaptersonadd", (data) => {
    const { projectId } = data;
    console.log("projectid4", projectId);

    queryDatabase(`SELECT * FROM userprojectchapters WHERE projectid = ?`, [
      projectId,
    ])
      .then((results) => {
        console.log("chapters fetched successfully:", results);
        io.to(`Project-${projectId}`).emit("projectchaptersonadd", results);
      })
      .catch((error) => {
        console.error("Error fetching chapters:", error);
      });
  });

  socket.on("getprojectchapterdetails", (data) => {
    const { chapterid } = data;
    console.log("chapterid1", chapterid);

    queryDatabase(
      `SELECT * FROM userprojectchapterdetails WHERE chapterid = ?`,
      [chapterid]
    )
      .then((results) => {
        console.log("chapter details fetched successfully:", results);
        socket.emit("projectchapterdetailsresult", results);
      })
      .catch((error) => {
        console.error("Error fetching chapter details:", error);
      });
  });

  socket.on("addprojectchapterdetails", (data) => {
    const { chapterid, title, sort } = data;
    console.log("chapterid2", chapterid, "title", title, "sort", sort);

    queryDatabase(
      "INSERT INTO userprojectchapterdetails (chapterid, title, sort, lastUpdate) VALUES (?, ?, ?, ?)",
      [chapterid, title, sort, moment().format("YYYYMMDDHHmmss")]
    )
      .then((results) => {
        console.log("project chapter details added successfully:", results);
        return io
          .to(`Chapter-${chapterid}`)
          .emit("addprojectchapterdetailsresult", {
            success: true,
            message: "Project chapter details added successfully",
            id: results.insertId,
            chapterid: chapterid,
            title: title,
            sort: sort,
            lastUpdate: moment().format("YYYYMMDDHHmmss"),
          });
      })
      .catch((error) => {
        console.error("Error adding project chapter details:", error);
        return socket.emit("addprojectchapterdetailsresult", {
          success: false,
          message: "Error adding project chapter details",
        });
      });
  });

  socket.on("deleteprojectchapterdetails", (data) => {
    const { detailid } = data;
    console.log("detailid", detailid);

    queryDatabase("DELETE FROM userprojectchapterdetails WHERE id = ?", [
      detailid,
    ])
      .then((results) => {
        console.log("project chapter details deleted successfully:", results);
        return socket.emit("deleteprojectchapterdetailsresult", {
          success: true,
          message: "Project chapter details deleted successfully",
          id: detailid,
        });
      })
      .catch((error) => {
        console.error("Error deleting project chapter details:", error);
        return socket.emit("deleteprojectchapterdetailsresult", {
          success: false,
          message: "Error deleting project chapter details",
        });
      });
  });

  socket.on("updateprojectchapterdetails", (data) => {
    const { detailid, title } = data;
    console.log("detailid", detailid, "title", title);

    queryDatabase(
      "UPDATE userprojectchapterdetails SET title = ?, lastUpdate = ? WHERE id = ?",
      [title, moment().format("YYYYMMDDHHmmss"), detailid]
    )
      .then((results) => {
        console.log("project chapter details updated successfully:", results);
        return socket.emit("updateprojectchapterdetailsresult", {
          success: true,
          message: "Project chapter details updated successfully",
          id: detailid,
          title: title,
          lastUpdate: moment().format("YYYYMMDDHHmmss"),
        });
      })
      .catch((error) => {
        console.error("Error updating project chapter details:", error);
        return socket.emit("updateprojectchapterdetailsresult", {
          success: false,
          message: "Error updating project chapter details",
        });
      });
  });

  socket.on("updateprojectdetailskeywords", (data) => {
    const { projectid, keywords } = data;
    console.log("projectid", projectid, "keywords", keywords);

    queryDatabase("UPDATE userprojects SET keywords = ? WHERE id = ?", [
      keywords,
      projectid,
    ])
      .then((results) => {
        console.log("project details updated successfully:", results);
        return socket.emit("updateprojectdetailskeywordsresult", {
          success: true,
          message: "Project details updated successfully",
          id: projectid,
          keywords: keywords,
        });
      })
      .catch((error) => {
        console.error("Error updating project details:", error);
        return socket.emit("updateprojectdetailskeywordsresult", {
          success: false,
          message: "Error updating project details",
        });
      });
  });

  socket.on("createnewproject", (data, projecttypename) => {
    const {
      userid,
      subjecttitle,
      progressstatus,
      progressvalue,
      projecttype,
      subprojecttype,
      degree,
      chapters,
      numberofarticles,
      deliverydate,
    } = data;
    console.log("projecttypenameeeeeeeeeeeeeeeeeeeeeee", projecttypename);
    console.log("dataaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", data);

    let finalnumberofarticles;
    if (projecttype === "4" && subprojecttype === "2") {
      finalnumberofarticles = numberofarticles;
    } else {
      finalnumberofarticles = "1";
    }
    console.log("finalnumberofarticles", finalnumberofarticles);
    const currentdatetime = moment().format("YYYYMMDD");
    const enrolldate = moment().format("YYYYMMDDHHmmss");
    let newdeliverydate;
    if (
      projecttype === "2" ||
      projecttype === "3" ||
      projecttype === "5" ||
      projecttype === "6"
    ) {
      newdeliverydate = moment(deliverydate).format("YYYYMMDD");
    }
    if (projecttype === "1") {
      newdeliverydate = moment().add(2, "year").format("YYYYMMDD");
    }
    if (projecttype === "4") {
      newdeliverydate = moment().add(3, "year").format("YYYYMMDD");
    }
    queryDatabase(
      `INSERT INTO userprojects
            (
            studentid,
            subjecttitle,
            progressstatus,
            progressvalue,
            projecttype,
            subprojecttype,
            numberofarticles,
            degree,
            enrolldate,
            deliverydate,
            lastupdate,
            date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userid,
        subjecttitle,
        progressstatus,
        progressvalue,
        projecttype,
        subprojecttype,
        numberofarticles,
        degree,
        enrolldate,
        newdeliverydate,
        currentdatetime,
        currentdatetime,
      ]
    )
      .then((results) => {
        console.log("project created successfully:", results);

        if (subprojecttype === "2" && numberofarticles > 0) {
          chapters.forEach((chapter, index) => {
            queryDatabase(
              `INSERT INTO userprojectchapters (projectid, title, sort, date) VALUES (?, ?, ?, ?)`,
              [results.insertId, chapter.title, chapter.id, currentdatetime]
            )
              .then((results1) => {
                console.log("chapter created successfully:", results1);
                [
                  "Introduction",
                  "Literature Review",
                  "Hypo&RQ",
                  "Methodology",
                  "Results",
                  "Discussion",
                  "Conclusion",
                  "Appendix",
                  "Bibliography",
                ].forEach((title) => {
                  insertUserProjectChapterDetails(results1.insertId, title);
                });
              })
              .catch((error) => {
                console.error("Error creating chapter:", error);
              });
          });
          return socket.emit("createnewprojectsuccess", {
            success: true,
            message: "Project created successfully",
            project: {
              ...data,
              projecttypename,
              id: results.insertId,
              deliverydate: newdeliverydate,
            },
          });
        } else {
          queryDatabase(
            `INSERT INTO userprojectchapters (projectid, title, sort, date) VALUES (?, ?, ?, ?)`,
            [results.insertId, "", "1", currentdatetime]
          )
            .then((results1) => {
              console.log("chapters created successfully:", results1);
              [
                "Introduction",
                "Literature Review",
                "Hypo&RQ",
                "Methodology",
                "Results",
                "Discussion",
                "Conclusion",
                "Appendix",
                "Bibliography",
              ].forEach((title) => {
                insertUserProjectChapterDetails(results1.insertId, title);
              });
              return socket.emit("createnewprojectsuccess", {
                success: true,
                message: "Project created successfully",
                project: {
                  ...data,
                  projecttypename,
                  id: results.insertId,
                  deliverydate: newdeliverydate,
                },
              });
            })
            .catch((error) => {
              console.error("Error creating chapters:", error);
              return socket.emit("createnewprojectsuccess", {
                success: false,
                message: "Error creating chapters",
              });
            });
        }
      })
      .catch((error) => {
        console.error("Error creating project:", error);
        return socket.emit("createnewprojectsuccess", {
          success: false,
          message: "Error creating project",
        });
      });
  });

  const insertUserProjectChapterDetails = (chapterid, title) => {
    const currentdatetime = moment().format("YYYYMMDDHHmmss");
    queryDatabase(
      `INSERT INTO userprojectchapterdetails (chapterid, title, content, lastUpdate) VALUES (?, ?, '', ?)`,
      [chapterid, title, currentdatetime]
    )
      .then((results) => {
        console.log("chapter details created successfully:", results);
      })
      .catch((error) => {
        console.error("Error creating chapter details:", error);
      });
  };

  socket.on("updateProjectDeliveryDate", (data) => {
    const { projectId, deliverydate } = data;
    console.log("projectid5", projectId, "deliverydate", deliverydate);

    queryDatabase(`UPDATE userprojects SET deliverydate = ? WHERE id = ?`, [
      deliverydate,
      projectId,
    ])
      .then((results) => {
        console.log("project delivery date updated successfully:", results);
        return socket.emit("updateProjectDeliveryDateSuccess", {
          success: true,
          message: "Project delivery date updated successfully",
          deliverydate: deliverydate,
        });
      })
      .catch((error) => {
        console.error("Error updating project delivery date:", error);
        return socket.emit("updateProjectDeliveryDateSuccess", {
          success: false,
          message: "Error updating project delivery date",
        });
      });
  });

  socket.on("updateProjectEnrollmentDate", (data) => {
    const { projectId, enrolldate } = data;
    console.log("projectid6", projectId, "enrolldate", enrolldate);

    queryDatabase(`UPDATE userprojects SET enrolldate = ? WHERE id = ?`, [
      enrolldate,
      projectId,
    ])
      .then((results) => {
        console.log("project enrollment date updated successfully:", results);
        return socket.emit("updateProjectEnrollmentDateSuccess", {
          success: true,
          message: "Project enrollment date updated successfully",
          enrolldate: enrolldate,
        });
      })
      .catch((error) => {
        console.error("Error updating project enrollment date:", error);
        return socket.emit("updateProjectEnrollmentDateSuccess", {
          success: false,
          message: "Error updating project enrollment date",
        });
      });
  });

  socket.on("addadvisorsandsubadvisors", (data) => {
    const { projectid, advisor, subadvisors } = data;

    // Check if projectid exists in projectadvisors
    queryDatabase("SELECT * FROM projectadvisors WHERE projectid = ?", [
      projectid,
    ])
      .then((results) => {
        if (results.length > 0) {
          // Update advisor
          queryDatabase(
            "UPDATE projectadvisors SET advisorid = ?, fullname = ?, email = ?, avatar = ? WHERE projectid = ?",
            [
              advisor.id,
              advisor.fullname,
              advisor.email,
              advisor.avatar,
              projectid,
            ]
          )
            .then((results) => {
              console.log("advisor updated successfully:", results);

              // Insert subadvisors
              const subadvisorsPromises = subadvisors.map((subadvisor) => {
                return queryDatabase(
                  "INSERT INTO projectsubadvisors (projectid, advisorid, fullname, email, avatar) VALUES (?, ?, ?, ?, ?)",
                  [
                    projectid,
                    subadvisor.id,
                    subadvisor.fullname,
                    subadvisor.email,
                    subadvisor.avatar,
                  ]
                );
              });
              Promise.all(subadvisorsPromises)
                .then((results) => {
                  console.log("subadvisors inserted successfully:", results);
                  console.log(
                    "projectid7",
                    projectid,
                    "advisor",
                    advisor,
                    "subadvisors",
                    subadvisors
                  );
                  return socket.emit("addadvisorsandsubadvisorsSuccess", {
                    success: true,
                    message: "Advisor and subadvisors added successfully",
                    advisor: advisor,
                    subadvisors: subadvisors,
                  });
                })
                .catch((error) => {
                  console.error("Error inserting subadvisors:", error);
                  return socket.emit("addadvisorsandsubadvisorsSuccess", {
                    success: false,
                    message: "Error inserting subadvisors",
                  });
                });
            })
            .catch((error) => {
              console.error("Error updating advisor:", error);
            });
        } else {
          // Insert advisor
          queryDatabase(
            "INSERT INTO projectadvisors (projectid, advisorid, fullname, email, avatar) VALUES (?, ?, ?, ?, ?)",
            [
              projectid,
              advisor.id,
              advisor.fullname,
              advisor.email,
              advisor.avatar,
            ]
          )
            .then((results) => {
              console.log("advisor inserted successfully:", results);
              // Insert subadvisors
              const subadvisorsPromises = subadvisors.map((subadvisor) => {
                return queryDatabase(
                  "INSERT INTO projectsubadvisors (projectid, advisorid, fullname, email, avatar) VALUES (?, ?, ?, ?, ?)",
                  [
                    projectid,
                    subadvisor.id,
                    subadvisor.fullname,
                    subadvisor.email,
                    subadvisor.avatar,
                  ]
                );
              });
              Promise.all(subadvisorsPromises)
                .then((results) => {
                  console.log("subadvisors inserted successfully:", results);
                  console.log(
                    "projectid8",
                    projectid,
                    "advisor",
                    advisor,
                    "subadvisors",
                    subadvisors
                  );
                  return socket.emit("addadvisorsandsubadvisorsSuccess", {
                    success: true,
                    message: "Advisor and subadvisors added successfully",
                    advisor: advisor,
                    subadvisors: subadvisors,
                  });
                })
                .catch((error) => {
                  console.error("Error inserting subadvisors:", error);
                  return socket.emit("addadvisorsandsubadvisorsSuccess", {
                    success: false,
                    message: "Error inserting subadvisors",
                  });
                });
            })
            .catch((error) => {
              console.error("Error inserting advisor:", error);
            });
        }
      })
      .catch((error) => {
        console.error("Error checking projectid in projectadvisors:", error);
      });
  });

  socket.on("updateprojectabstract", (data) => {
    const { projectid, abstract } = data;
    console.log("projectid9", projectid, "abstract", abstract);

    queryDatabase("UPDATE userprojects SET abstract = ? WHERE id = ?", [
      abstract,
      projectid,
    ])
      .then((results) => {
        console.log("project abstract updated successfully:", results);
        return socket.emit("updateprojectabstractsuccess", {
          success: true,
          message: "Project abstract updated successfully",
          abstract: abstract,
        });
      })
      .catch((error) => {
        console.error("Error updating project abstract:", error);
        return socket.emit("updateprojectabstractsuccess", {
          success: false,
          message: "Error updating project abstract",
        });
      });
  });

  socket.on("updateprojectchapter", (data) => {
    const { projectid, chapterid, chapter, type, sort } = data;
    console.log(
      "projectid10",
      projectid,
      "chapterid",
      chapterid,
      "chapter",
      chapter,
      "type",
      type,
      "sort",
      sort
    );

    queryDatabase("UPDATE userprojectchapters SET title = ? WHERE id = ?", [
      chapter,
      chapterid,
    ])
      .then((results) => {
        console.log("project chapter updated successfully:", results);
        return socket.emit("updateprojectchaptersuccess", {
          success: true,
          message: "Project chapter updated successfully",
          chapter: chapter,
          chapterid: chapterid,
        });
      })
      .catch((error) => {
        console.error("Error updating project chapter:", error);
        return socket.emit("updateprojectchaptersuccess", {
          success: false,
          message: "Error updating project chapter",
        });
      });
  });

  socket.on("addprojectchapter", (data) => {
    const { projectid, chapter, type, sort } = data;
    const currentdatetime = moment().format("YYYYMMDDHHmmss");
    console.log(
      "projectid11",
      projectid,
      "chapter",
      chapter,
      "type",
      type,
      "sort",
      sort
    );

    queryDatabase(
      "INSERT INTO userprojectchapters (projectid, title, sort, date) VALUES (?, ?, ?, ?)",
      [projectid, chapter, sort + 1, currentdatetime]
    )
      .then((results) => {
        console.log("project chapter added successfully:", results);
        [
          "Introduction",
          "Literature Review",
          "Hypo&RQ",
          "Methodology",
          "Results",
          "Discussion",
          "Conclusion",
          "Appendix",
          "Bibliography",
        ].forEach((title) => {
          insertUserProjectChapterDetails(results.insertId, title);
        });
        return socket.emit("addprojectchaptersuccess", {
          success: true,
          message: "Project chapter added successfully",
          chapter: chapter,
          chapterid: results.insertId,
          sort: sort + 1,
        });
      })
      .catch((error) => {
        console.error("Error adding project chapter:", error);
        return socket.emit("addprojectchaptersuccess", {
          success: false,
          message: "Error adding project chapter",
        });
      });
  });

  socket.on("deleteprojectchapter", (data) => {
    const { projectid, chapterid } = data;
    console.log("projectid12", projectid, "chapterid", chapterid);

    queryDatabase("DELETE FROM userprojectchapters WHERE id = ?", [chapterid])
      .then((results) => {
        console.log("project chapter deleted successfully:", results);

        queryDatabase(
          "DELETE FROM userprojectchapterdetails WHERE chapterid = ?",
          [chapterid]
        )
          .then((results1) => {
            console.log(
              "project chapter details deleted successfully:",
              results1
            );
          })
          .catch((error) => {
            console.error("Error deleting project chapter:", error);
            return socket.emit("deleteprojectchaptersuccess", {
              success: false,
              message: "Error deleting project chapter",
            });
          });
        return socket.emit("deleteprojectchaptersuccess", {
          success: true,
          message: "Project chapter deleted successfully",
          chapterid: chapterid,
        });
      })
      .catch((error) => {
        console.error("Error deleting project chapter:", error);
        return socket.emit("deleteprojectchaptersuccess", {
          success: false,
          message: "Error deleting project chapter",
        });
      });
  });

  socket.on("joinProject", (data) => {
    const { projectid } = data;
    console.log("joinProject", projectid, "socketid", socket.id);

    // socket.rooms.forEach(room => {
    //     if (room !== socket.id) {
    //       socket.leave(room);
    //     }
    //   });

    Object.keys(socket.rooms).forEach((room) => {
      if (room.startsWith("Project-") && room !== socket.id) {
        socket.leave(room);
        console.log(`Left room: ${room}`);
      }
    });

    socket.join(`Project-${projectid}`);
    // Track room membership
    if (!projectRooms.has(`Project-${projectid}`)) {
      projectRooms.set(`Project-${projectid}`, new Set());
    }
    projectRooms.get(`Project-${projectid}`).add(socket.id);

    io.to(`Project-${projectid}`).emit("joinProjectSuccess", {
      projectid,
      userId: socket.id,
      users: Array.from(projectRooms.get(`Project-${projectid}`)).length,
    });

    socket.emit("joinProjectSuccessResult", {
      success: true,
      message: "Joined room successfully",
    });
  });

  socket.on("joinChapter", (data) => {
    const { chapterid } = data;
    console.log("joinChapter", chapterid, "socketid", socket.id);

    // socket.rooms.forEach(room => {
    //     if (room !== socket.id) {
    //       socket.leave(room);
    //     }
    //   });

    Object.keys(socket.rooms).forEach((room) => {
      if (room.startsWith("Chapter-") && room !== socket.id) {
        socket.leave(room);
        console.log(`Left room: ${room}`);
      }
    });

    socket.join(`Chapter-${chapterid}`);
    // Track room membership
    if (!projectRooms.has(`Chapter-${chapterid}`)) {
      projectRooms.set(`Chapter-${chapterid}`, new Set());
    }
    projectRooms.get(`Chapter-${chapterid}`).add(socket.id);

    io.to(`Chapter-${chapterid}`).emit("joinChapterSuccess", {
      chapterid,
      userId: socket.id,
      users: Array.from(projectRooms.get(`Chapter-${chapterid}`)).length,
    });

    socket.emit("joinChapterSuccessResult", {
      success: true,
      message: "Joined room successfully",
    });
  });

  socket.on("joinChapterTitle", (data) => {
    const { chapterid } = data;
    console.log("joinChapterTitle", chapterid, "socketid", socket.id);

    // socket.rooms.forEach(room => {
    //     if (room !== socket.id) {
    //       socket.leave(room);
    //     }
    //   });

    Object.keys(socket.rooms).forEach((room) => {
      if (room.startsWith("ChapterTitle-") && room !== socket.id) {
        socket.leave(room);
        console.log(`Left room: ${room}`);
      }
    });

    socket.join(`ChapterTitle-${chapterid}`);
    // Track room membership
    if (!projectRooms.has(`ChapterTitle-${chapterid}`)) {
      projectRooms.set(`ChapterTitle-${chapterid}`, new Set());
    }
    projectRooms.get(`ChapterTitle-${chapterid}`).add(socket.id);

    io.to(`ChapterTitle-${chapterid}`).emit("joinChapterTitleSuccess", {
      chapterid,
      userId: socket.id,
      users: Array.from(projectRooms.get(`ChapterTitle-${chapterid}`)).length,
    });

    socket.emit("joinChapterTitle", {
      success: true,
      message: "Joined room successfully",
    });
  });

  // Multi-user editing events
  socket.on("joinSection", (data) => {
    const { detailsid, userid, username, projectId } = data;
    console.log(`User ${username} (${userid}) joined section ${detailsid}`);

    const sectionRoom = `Section-${detailsid}`;
    socket.join(sectionRoom);

    // Store user info in socket
    socket.userData = { userid, username, detailsid };

    // Notify other users in the same section
    socket.to(sectionRoom).emit("userJoinedSection", {
      userid,
      username,
      detailsid,
      projectId,
    });
  });

  socket.on("leaveSection", (data) => {
    const { detailsid, userid, username, projectId } = data;
    console.log(`User ${username} (${userid}) left section ${detailsid}`);

    const sectionRoom = `Section-${detailsid}`;
    socket.leave(sectionRoom);

    // Notify other users in the same section
    socket.to(sectionRoom).emit("userLeftSection", {
      userid,
      username,
      detailsid,
      projectId,
    });
  });

  socket.on("userTyping", (data) => {
    const { detailsid, userid, username } = data;
    const sectionRoom = `Section-${detailsid}`;

    // Broadcast to other users in the same section (not the sender)
    socket.to(sectionRoom).emit("userTyping", {
      detailsid,
      userid,
      username,
    });
  });

  socket.on("userStoppedTyping", (data) => {
    const { detailsid, userid, username } = data;
    const sectionRoom = `Section-${detailsid}`;

    // Broadcast to other users in the same section (not the sender)
    socket.to(sectionRoom).emit("userStoppedTyping", {
      detailsid,
      userid,
      username,
    });
  });

  socket.on("getprofile", (data) => {
    const { profileId } = data;
    console.log("profileId", profileId);
    queryDatabase(
      `
            SELECT
            u.id,
            u.firstname,
            u.lastname,
            u.avatar,
            u.role,
            r.rolename as rolename
            FROM users u
            LEFT JOIN userroles r ON u.role = r.id
            WHERE u.id = ?`,
      [profileId]
    )
      .then(async (results) => {
        if (!results || results.length === 0) {
          return socket.emit("profileresult", { error: "User not found" });
        }

        const userData = results[0];
        let roleSpecificData = null;
        console.log(
          "userData.roleuserData.roleuserData.roleuserData.role",
          userData.role
        );

        // Get role-specific data based on roleId
        switch (
          userData.role.toString() // Convert to string to match your comparison
        ) {
          case "1": // Student
            roleSpecificData = await queryDatabase(
              `
                        SELECT us.*,
                        d.name as degreename,

                        CASE
                            WHEN us.researchlabid = 0 THEN us.researchlabname
                            ELSE (SELECT JSON_ARRAYAGG(JSON_OBJECT('fullname', fullname, 'avatar', avatar)) FROM userlab WHERE userid = us.researchlabid)
                        END AS lab_info,
                        CASE
                            WHEN us.institutionid = 0 THEN us.institutionname
                            ELSE (SELECT JSON_ARRAYAGG(JSON_OBJECT('fullname', fullname, 'avatar', avatar)) FROM userinstitution WHERE userid = us.institutionid)
                        END AS institution_info

                        FROM userstudent us
                        INNER JOIN degrees d ON us.degree = d.id
                        WHERE us.userid = ?`,
              [profileId]
            );
            console.log("Student data:", roleSpecificData);
            break;

          case "2": // Advisor
            roleSpecificData = await queryDatabase(
              `
                        SELECT
                        ua.*,
                        CASE
                            WHEN ua.researchlabid = 0 THEN ua.researchlabname
                            ELSE (SELECT JSON_ARRAYAGG(JSON_OBJECT('fullname', fullname, 'avatar', avatar)) FROM userlab WHERE userid = ua.researchlabid)
                        END AS lab_info,
                        CASE
                            WHEN ua.institutionid = 0 THEN ua.institutionname
                            ELSE (SELECT JSON_ARRAYAGG(JSON_OBJECT('fullname', fullname, 'avatar', avatar)) FROM userinstitution WHERE userid = ua.institutionid)
                        END AS institution_info
                        FROM useradvisor ua
                        WHERE ua.userid = ?`,
              [profileId]
            );
            console.log("Advisor data:", roleSpecificData);
            break;

          case "3": // Lab
            roleSpecificData = await queryDatabase(
              `
                        SELECT
                        ul.*,
                        CASE
                            WHEN ul.institutionid = 0 THEN ul.institutionname
                            ELSE (SELECT JSON_ARRAYAGG(JSON_OBJECT('fullname', fullname, 'avatar', avatar)) FROM userinstitution WHERE userid = ul.institutionid)
                        END AS institution_info
                        FROM userlab ul
                        WHERE ul.userid = ?`,
              [profileId]
            );
            console.log("Lab data:", roleSpecificData);
            break;
        }

        // Combine all data into a single response
        const response = {
          ...userData,
          details: roleSpecificData ? roleSpecificData[0] : null,
        };

        console.log("response", response);

        return socket.emit("profileresult", response);
      })
      .catch((error) => {
        console.error("Error getting profile:", error);
        return socket.emit("profileresult", []);
      });
  });

  // projectchapterdetailscontent socket events
  socket.on("getchapterdetailscontent", (data) => {
    console.log("=== getchapterdetailscontent EVENT RECEIVED ===");
    console.log("Received data:", data);

    const { detailsid } = data;

    if (!detailsid) {
      console.error("detailsid is required");
      return socket.emit("getchapterdetailscontentresult", {
        success: false,
        message: "detailsid is required",
      });
    }

    const query =
      "SELECT content, comment, footnote, reference FROM projectchapterdetailscontent WHERE detailsid = ?";
    console.log("Executing query:", query);
    console.log("With parameters:", [detailsid]);
    queryDatabase(query, [detailsid])
      .then((results) => {
        console.log("Query results:", results);
        return socket.emit("getchapterdetailscontentresult", {
          success: true,
          detailsid: detailsid,
          data:
            results.length > 0
              ? results[0]
              : { content: "", comment: "", footnote: "", reference: "" },
        });
      })
      .catch((error) => {
        console.error("Error getting chapter details content:", error);
        return socket.emit("getchapterdetailscontentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  socket.on("updatechaptercontentonly", (data) => {
    console.log("=== updatechaptercontentonly EVENT RECEIVED ===");
    console.log("Received data:", data);

    const {
      detailsid,
      content,
      comment = "",
      footnote = "",
      reference = "",
    } = data;
    if (!detailsid || content === undefined) {
      console.error("detailsid and content are required");
      return socket.emit("updatechaptercontentonlyresult", {
        success: false,
        message: "detailsid and content are required",
      });
    }
    // Try update first
    const updateQuery = `UPDATE projectchapterdetailscontent SET content = ?, comment = ?, footnote = ?, reference = ? WHERE detailsid = ?`;
    queryDatabase(updateQuery, [
      content,
      comment,
      footnote,
      reference,
      detailsid,
    ])
      .then((result) => {
        if (result.affectedRows === 0) {
          // No row updated, insert new
          const insertQuery = `INSERT INTO projectchapterdetailscontent (detailsid, content, comment, footnote, reference) VALUES (?, ?, ?, ?, ?)`;
          return queryDatabase(insertQuery, [
            detailsid,
            content,
            comment,
            footnote,
            reference,
          ]);
        }
        return result;
      })
      .then((result) => {
        return socket.emit("updatechaptercontentonlyresult", {
          success: true,
          message: "Content updated successfully",
          data: result,
        });
      })
      .catch((error) => {
        console.error("Error updating chapter content:", error);
        return socket.emit("updatechaptercontentonlyresult", {
          success: false,
          message: error.message,
        });
      });
  });

  socket.on("addchapterdetailscontent", (data) => {
    console.log("=== addchapterdetailscontent EVENT RECEIVED ===");
    console.log("Received data:", data);

    const { detailsid, content, comment, footnote, reference } = data;

    if (!detailsid) {
      console.error("detailsid is required");
      return socket.emit("addchapterdetailscontentresult", {
        success: false,
        message: "detailsid is required",
      });
    }

    const query = `
            INSERT INTO projectchapterdetailscontent 
            (detailsid, content, comment, footnote, reference)
            VALUES (?, ?, ?, ?, ?)
        `;

    console.log("Executing query:", query);
    console.log("With parameters:", [
      detailsid,
      content || "",
      comment || "",
      footnote || "",
      reference || "",
    ]);

    queryDatabase(query, [
      detailsid,
      content || "",
      comment || "",
      footnote || "",
      reference || "",
    ])
      .then((result) => {
        console.log("Insert result:", result);
        return socket.emit("addchapterdetailscontentresult", {
          success: true,
          message: "Content added successfully",
          data: { rowid: result.insertId, ...data },
        });
      })
      .catch((error) => {
        console.error("Error adding chapter details content:", error);
        return socket.emit("addchapterdetailscontentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  socket.on("updatechapterdetailscontent", (data) => {
    console.log("=== updatechapterdetailscontent EVENT RECEIVED ===");
    console.log("Received data:", data);

    const { rowid, detailsid, content, comment, footnote, reference } = data;

    if (!rowid && !detailsid) {
      console.error("Either rowid or detailsid is required");
      return socket.emit("updatechapterdetailscontentresult", {
        success: false,
        message: "Either rowid or detailsid is required",
      });
    }

    let query, params;

    if (rowid) {
      query = `
                UPDATE projectchapterdetailscontent 
                SET content = ?, comment = ?, footnote = ?, reference = ?
                WHERE rowid = ?
            `;
      params = [
        content || "",
        comment || "",
        footnote || "",
        reference || "",
        rowid,
      ];
    } else {
      query = `
                UPDATE projectchapterdetailscontent 
                SET content = ?, comment = ?, footnote = ?, reference = ?
                WHERE detailsid = ?
            `;
      params = [
        content || "",
        comment || "",
        footnote || "",
        reference || "",
        detailsid,
      ];
    }

    console.log("Executing query:", query);
    console.log("With parameters:", params);

    queryDatabase(query, params)
      .then((result) => {
        console.log("Update result:", result);
        return socket.emit("updatechapterdetailscontentresult", {
          success: true,
          message: "Content updated successfully",
          data: result,
        });
      })
      .catch((error) => {
        console.error("Error updating chapter details content:", error);
        return socket.emit("updatechapterdetailscontentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  socket.on("deletechapterdetailscontent", (data) => {
    console.log("=== deletechapterdetailscontent EVENT RECEIVED ===");
    console.log("Received data:", data);

    const { rowid, detailsid } = data;

    if (!rowid && !detailsid) {
      console.error("Either rowid or detailsid is required");
      return socket.emit("deletechapterdetailscontentresult", {
        success: false,
        message: "Either rowid or detailsid is required",
      });
    }

    let query, params;

    if (rowid) {
      query = "DELETE FROM projectchapterdetailscontent WHERE rowid = ?";
      params = [rowid];
    } else {
      query = "DELETE FROM projectchapterdetailscontent WHERE detailsid = ?";
      params = [detailsid];
    }

    console.log("Executing query:", query);
    console.log("With parameters:", params);

    queryDatabase(query, params)
      .then((result) => {
        console.log("Delete result:", result);
        return socket.emit("deletechapterdetailscontentresult", {
          success: true,
          message: "Content deleted successfully",
          data: result,
        });
      })
      .catch((error) => {
        console.error("Error deleting chapter details content:", error);
        return socket.emit("deletechapterdetailscontentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  socket.on("getallchapterdetailscontent", (data) => {
    console.log("=== getallchapterdetailscontent EVENT RECEIVED ===");
    console.log("Received data:", data);

    const query =
      "SELECT * FROM projectchapterdetailscontent ORDER BY rowid DESC";
    console.log("Executing query:", query);

    queryDatabase(query)
      .then((results) => {
        console.log("Query results count:", results.length);
        return socket.emit("getallchapterdetailscontentresult", {
          success: true,
          data: results,
        });
      })
      .catch((error) => {
        console.error("Error getting all chapter details content:", error);
        return socket.emit("getallchapterdetailscontentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  socket.on("searchchapterdetailscontent", (data) => {
    console.log("=== searchchapterdetailscontent EVENT RECEIVED ===");
    console.log("Received data:", data);

    const { searchTerm } = data;

    if (!searchTerm) {
      console.error("searchTerm is required");
      return socket.emit("searchchapterdetailscontentresult", {
        success: false,
        message: "searchTerm is required",
      });
    }

    const query = `
            SELECT * FROM projectchapterdetailscontent 
            WHERE content LIKE ? OR comment LIKE ? OR footnote LIKE ? OR reference LIKE ?
            ORDER BY rowid DESC
        `;
    const searchPattern = `%${searchTerm}%`;
    const params = [searchPattern, searchPattern, searchPattern, searchPattern];

    console.log("Executing query:", query);
    console.log("With search pattern:", searchPattern);

    queryDatabase(query, params)
      .then((results) => {
        console.log("Search results count:", results.length);
        return socket.emit("searchchapterdetailscontentresult", {
          success: true,
          data: results,
        });
      })
      .catch((error) => {
        console.error("Error searching chapter details content:", error);
        return socket.emit("searchchapterdetailscontentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // ===== GLOBAL COMMENTS HANDLERS =====

  // Get all global comments for a project
  socket.on("getglobalcomments", (data) => {
    const { projectId } = data;

    if (!projectId) {
      return socket.emit("getglobalcommentsresult", {
        success: false,
        message: "Project ID is required",
      });
    }

    queryDatabase(
      "SELECT * FROM projectglobalcomments WHERE projectid = ? ORDER BY timestamp DESC",
      [projectId]
    )
      .then((results) => {
        const comments = results.map((row) => ({
          ...row,
          replies: row.replies ? JSON.parse(row.replies) : [],
        }));
        socket.emit("getglobalcommentsresult", {
          success: true,
          data: comments,
        });
      })
      .catch((error) => {
        console.error("Error getting global comments:", error);
        socket.emit("getglobalcommentsresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // Add a new global comment
  socket.on("addglobalcomment", (data) => {
    const { projectId, id, title, text, author, timestamp } = data;

    if (!projectId || !id || !text) {
      return socket.emit("addglobalcommentresult", {
        success: false,
        message: "Missing required fields",
      });
    }

    queryDatabase(
      "INSERT INTO projectglobalcomments (projectid, commentid, title, text, author, timestamp, replies) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        projectId,
        id,
        title || "",
        text,
        author || "Anonymous",
        timestamp,
        JSON.stringify([]),
      ]
    )
      .then(() => {
        socket.emit("addglobalcommentresult", {
          success: true,
          commentId: id,
        });
      })
      .catch((error) => {
        console.error("Error adding global comment:", error);
        socket.emit("addglobalcommentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // Update global comment text
  socket.on("updateglobalcomment", (data) => {
    const { projectId, commentId, text } = data;

    if (!projectId || !commentId || !text) {
      return socket.emit("updateglobalcommentresult", {
        success: false,
        message: "Missing required fields",
      });
    }

    queryDatabase(
      "UPDATE projectglobalcomments SET text = ?, updated_at = CURRENT_TIMESTAMP WHERE projectid = ? AND commentid = ?",
      [text, projectId, commentId]
    )
      .then(() => {
        socket.emit("updateglobalcommentresult", {
          success: true,
        });
      })
      .catch((error) => {
        console.error("Error updating global comment:", error);
        socket.emit("updateglobalcommentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // Delete global comment
  socket.on("deleteglobalcomment", (data) => {
    const { projectId, commentId } = data;

    if (!projectId || !commentId) {
      return socket.emit("deleteglobalcommentresult", {
        success: false,
        message: "Missing required fields",
      });
    }

    queryDatabase(
      "DELETE FROM projectglobalcomments WHERE projectid = ? AND commentid = ?",
      [projectId, commentId]
    )
      .then(() => {
        socket.emit("deleteglobalcommentresult", {
          success: true,
        });
      })
      .catch((error) => {
        console.error("Error deleting global comment:", error);
        socket.emit("deleteglobalcommentresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // Add reply to global comment
  socket.on("addglobalcommentreply", (data) => {
    const { projectId, commentId, replyId, text, author, timestamp } = data;

    if (!projectId || !commentId || !replyId || !text) {
      return socket.emit("addglobalcommentreplyresult", {
        success: false,
        message: "Missing required fields",
      });
    }

    // First get the current replies
    queryDatabase(
      "SELECT replies FROM projectglobalcomments WHERE projectid = ? AND commentid = ?",
      [projectId, commentId]
    )
      .then((results) => {
        if (results.length === 0) {
          throw new Error("Comment not found");
        }

        const currentReplies = results[0].replies
          ? JSON.parse(results[0].replies)
          : [];
        const newReply = {
          id: replyId,
          text,
          author: author || "Anonymous",
          timestamp,
        };
        const updatedReplies = [...currentReplies, newReply];

        return queryDatabase(
          "UPDATE projectglobalcomments SET replies = ?, updated_at = CURRENT_TIMESTAMP WHERE projectid = ? AND commentid = ?",
          [JSON.stringify(updatedReplies), projectId, commentId]
        );
      })
      .then(() => {
        socket.emit("addglobalcommentreplyresult", {
          success: true,
        });
      })
      .catch((error) => {
        console.error("Error adding global comment reply:", error);
        socket.emit("addglobalcommentreplyresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // Update reply in global comment
  socket.on("updateglobalcommentreply", (data) => {
    const { projectId, commentId, replyId, text } = data;

    if (!projectId || !commentId || !replyId || !text) {
      return socket.emit("updateglobalcommentreplyresult", {
        success: false,
        message: "Missing required fields",
      });
    }

    // Get current replies
    queryDatabase(
      "SELECT replies FROM projectglobalcomments WHERE projectid = ? AND commentid = ?",
      [projectId, commentId]
    )
      .then((results) => {
        if (results.length === 0) {
          throw new Error("Comment not found");
        }

        const currentReplies = results[0].replies
          ? JSON.parse(results[0].replies)
          : [];
        const updatedReplies = currentReplies.map((r) =>
          r.id === replyId ? { ...r, text } : r
        );

        return queryDatabase(
          "UPDATE projectglobalcomments SET replies = ?, updated_at = CURRENT_TIMESTAMP WHERE projectid = ? AND commentid = ?",
          [JSON.stringify(updatedReplies), projectId, commentId]
        );
      })
      .then(() => {
        socket.emit("updateglobalcommentreplyresult", {
          success: true,
        });
      })
      .catch((error) => {
        console.error("Error updating global comment reply:", error);
        socket.emit("updateglobalcommentreplyresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // Delete reply from global comment
  socket.on("deleteglobalcommentreply", (data) => {
    const { projectId, commentId, replyId } = data;

    if (!projectId || !commentId || !replyId) {
      return socket.emit("deleteglobalcommentreplyresult", {
        success: false,
        message: "Missing required fields",
      });
    }

    // Get current replies
    queryDatabase(
      "SELECT replies FROM projectglobalcomments WHERE projectid = ? AND commentid = ?",
      [projectId, commentId]
    )
      .then((results) => {
        if (results.length === 0) {
          throw new Error("Comment not found");
        }

        const currentReplies = results[0].replies
          ? JSON.parse(results[0].replies)
          : [];
        const updatedReplies = currentReplies.filter((r) => r.id !== replyId);

        return queryDatabase(
          "UPDATE projectglobalcomments SET replies = ?, updated_at = CURRENT_TIMESTAMP WHERE projectid = ? AND commentid = ?",
          [JSON.stringify(updatedReplies), projectId, commentId]
        );
      })
      .then(() => {
        socket.emit("deleteglobalcommentreplyresult", {
          success: true,
        });
      })
      .catch((error) => {
        console.error("Error deleting global comment reply:", error);
        socket.emit("deleteglobalcommentreplyresult", {
          success: false,
          message: error.message,
        });
      });
  });

  // ===== END GLOBAL COMMENTS HANDLERS =====

  // ===== OLD CHAPTER TABLES/FIGURES HANDLERS - REMOVED =====
  // These have been replaced by individual row-based handlers:
  // - savechapterdetailsfigure / getchapterdetailsfigures / deletechapterdetailsfigure
  // - savechapterdetailstable / getchapterdetailstables / deletechapterdetailstable
  // Old tables: chapterfigures, chaptertables (array-based storage)
  // New tables: chapterdetailsfigures, chapterdetailstables (individual row per item)
  // ===== END OLD CHAPTER TABLES/FIGURES HANDLERS =====

  // ===== NEW INDIVIDUAL FIGURES/TABLES HANDLERS =====

  // Save/Update individual figure
  socket.on("savechapterdetailsfigure", (data) => {
    const {
      detailsid,
      figureid,
      title,
      src,
      alt,
      width,
      height,
      position,
      figureOrder,
      sectionId,
      sectionTitle,
    } = data;

    console.log("Saving figure:", { detailsid, figureid, title, figureOrder });

    if (!detailsid || !figureid) {
      return socket.emit("savechapterdetailsfigureresult", {
        success: false,
        error: "Missing detailsid or figureid",
      });
    }

    // Check if exists, update or insert
    queryDatabase(
      "SELECT id FROM chapterdetailsfigures WHERE detailsid = ? AND figureid = ?",
      [detailsid, figureid]
    )
      .then((results) => {
        if (results.length > 0) {
          // Update existing
          return queryDatabase(
            "UPDATE chapterdetailsfigures SET title = ?, src = ?, alt = ?, width = ?, height = ?, position = ?, figureOrder = ?, sectionId = ?, sectionTitle = ?, updated_at = CURRENT_TIMESTAMP WHERE detailsid = ? AND figureid = ?",
            [
              title,
              src,
              alt,
              width,
              height,
              position,
              figureOrder || position + 1,
              sectionId,
              sectionTitle,
              detailsid,
              figureid,
            ]
          );
        } else {
          // Insert new
          return queryDatabase(
            "INSERT INTO chapterdetailsfigures (detailsid, figureid, title, src, alt, width, height, position, figureOrder, sectionId, sectionTitle) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
              detailsid,
              figureid,
              title,
              src,
              alt,
              width,
              height,
              position,
              figureOrder || position + 1,
              sectionId,
              sectionTitle,
            ]
          );
        }
      })
      .then(() => {
        console.log(
          "Figure saved successfully:",
          figureid,
          "at position",
          position,
          "with order",
          figureOrder
        );
        // Broadcast to all clients in the room that figures have been updated
        io.to(`chapter-${detailsid}`).emit("figureupdated", {
          detailsid,
          figureid,
        });
        socket.emit("savechapterdetailsfigureresult", { success: true });
      })
      .catch((error) => {
        console.error("Error saving figure:", error);
        socket.emit("savechapterdetailsfigureresult", {
          success: false,
          error: error.message,
        });
      });
  });

  // Get all figures for a detailsid
  socket.on("getchapterdetailsfigures", (data) => {
    const { detailsid } = data;

    if (!detailsid) {
      return socket.emit("getchapterdetailsfiguresresult", {
        success: false,
        figures: [],
        detailsid: detailsid,
      });
    }

    queryDatabase(
      "SELECT * FROM chapterdetailsfigures WHERE detailsid = ? ORDER BY position ASC, figureOrder ASC, figureid ASC",
      [detailsid]
    )
      .then((results) => {
        console.log(
          `Found ${results.length} figures for detailsid ${detailsid}`
        );
        socket.emit("getchapterdetailsfiguresresult", {
          success: true,
          figures: results,
          detailsid: detailsid,
        });
      })
      .catch((error) => {
        console.error("Error getting figures:", error);
        socket.emit("getchapterdetailsfiguresresult", {
          success: false,
          figures: [],
          detailsid: detailsid,
        });
      });
  });

  // Delete individual figure
  socket.on("deletechapterdetailsfigure", (data) => {
    const { detailsid, figureid } = data;

    console.log("Deleting figure:", { detailsid, figureid });

    if (!detailsid || !figureid) {
      return socket.emit("deletechapterdetailsfigureresult", {
        success: false,
        detailsid: detailsid,
      });
    }

    queryDatabase(
      "DELETE FROM chapterdetailsfigures WHERE detailsid = ? AND figureid = ?",
      [detailsid, figureid]
    )
      .then(() => {
        console.log("Figure deleted successfully");
        // Broadcast to all clients that figures have been updated
        io.to(`chapter-${detailsid}`).emit("figureupdated", { detailsid });
        socket.emit("deletechapterdetailsfigureresult", {
          success: true,
          detailsid: detailsid,
        });
      })
      .catch((error) => {
        console.error("Error deleting figure:", error);
        socket.emit("deletechapterdetailsfigureresult", {
          success: false,
          detailsid: detailsid,
        });
      });
  });

  // Batch update figure orders (called after reordering in editor)
  socket.on("updatefigureorders", (data) => {
    const { detailsid, figures } = data;

    console.log("Updating figure orders:", {
      detailsid,
      count: figures?.length,
    });

    if (!detailsid || !figures || !Array.isArray(figures)) {
      return socket.emit("updatefigureordersresult", {
        success: false,
        error: "Missing or invalid data",
      });
    }

    // Update each figure's position and figureOrder
    const updatePromises = figures.map((fig, index) => {
      return queryDatabase(
        "UPDATE chapterdetailsfigures SET position = ?, figureOrder = ?, updated_at = CURRENT_TIMESTAMP WHERE detailsid = ? AND figureid = ?",
        [index, index + 1, detailsid, fig.figureid || fig.id]
      );
    });

    Promise.all(updatePromises)
      .then(() => {
        console.log("All figure orders updated successfully");
        // Broadcast to all clients in the room
        io.to(`chapter-${detailsid}`).emit("figureordersupdated", {
          detailsid,
        });
        socket.emit("updatefigureordersresult", { success: true });
      })
      .catch((error) => {
        console.error("Error updating figure orders:", error);
        socket.emit("updatefigureordersresult", {
          success: false,
          error: error.message,
        });
      });
  });

  // Save/Update individual table
  socket.on("savechapterdetailstable", (data) => {
    const {
      detailsid,
      tableid,
      title,
      content,
      position,
      tableOrder,
      sectionId,
      sectionTitle,
    } = data;

    console.log("Saving table:", { detailsid, tableid, title, tableOrder });

    if (!detailsid || !tableid) {
      return socket.emit("savechapterdetailstableresult", {
        success: false,
        error: "Missing detailsid or tableid",
      });
    }

    // Check if exists, update or insert
    queryDatabase(
      "SELECT id FROM chapterdetailstables WHERE detailsid = ? AND tableid = ?",
      [detailsid, tableid]
    )
      .then((results) => {
        if (results.length > 0) {
          // Update existing
          return queryDatabase(
            "UPDATE chapterdetailstables SET title = ?, content = ?, position = ?, tableOrder = ?, sectionId = ?, sectionTitle = ?, updated_at = CURRENT_TIMESTAMP WHERE detailsid = ? AND tableid = ?",
            [
              title,
              content,
              position,
              tableOrder || position + 1,
              sectionId,
              sectionTitle,
              detailsid,
              tableid,
            ]
          );
        } else {
          // Insert new
          return queryDatabase(
            "INSERT INTO chapterdetailstables (detailsid, tableid, title, content, position, tableOrder, sectionId, sectionTitle) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
              detailsid,
              tableid,
              title,
              content,
              position,
              tableOrder || position + 1,
              sectionId,
              sectionTitle,
            ]
          );
        }
      })
      .then(() => {
        console.log("Table saved successfully");
        // Broadcast to all clients in the room
        io.to(`chapter-${detailsid}`).emit("tableupdated", {
          detailsid,
          tableid,
        });
        socket.emit("savechapterdetailstableresult", { success: true });
      })
      .catch((error) => {
        console.error("Error saving table:", error);
        socket.emit("savechapterdetailstableresult", {
          success: false,
          error: error.message,
        });
      });
  });

  // Get all tables for a detailsid
  socket.on("getchapterdetailstables", (data) => {
    const { detailsid } = data;

    if (!detailsid) {
      return socket.emit("getchapterdetailstablesresult", {
        success: false,
        tables: [],
      });
    }

    queryDatabase(
      "SELECT * FROM chapterdetailstables WHERE detailsid = ? ORDER BY position ASC, tableid ASC",
      [detailsid]
    )
      .then((results) => {
        console.log(
          `Found ${results.length} tables for detailsid ${detailsid}`
        );
        socket.emit("getchapterdetailstablesresult", {
          success: true,
          tables: results,
        });
      })
      .catch((error) => {
        console.error("Error getting tables:", error);
        socket.emit("getchapterdetailstablesresult", {
          success: false,
          tables: [],
        });
      });
  });

  // Delete individual table
  socket.on("deletechapterdetailstable", (data) => {
    const { detailsid, tableid } = data;

    console.log("Deleting table:", { detailsid, tableid });

    if (!detailsid || !tableid) {
      return socket.emit("deletechapterdetailstableresult", { success: false });
    }

    queryDatabase(
      "DELETE FROM chapterdetailstables WHERE detailsid = ? AND tableid = ?",
      [detailsid, tableid]
    )
      .then(() => {
        console.log("Table deleted successfully");
        socket.emit("deletechapterdetailstableresult", { success: true });
      })
      .catch((error) => {
        console.error("Error deleting table:", error);
        socket.emit("deletechapterdetailstableresult", { success: false });
      });
  });

  // Batch update table orders (called after reordering in editor)
  socket.on("updatetableorders", (data) => {
    const { detailsid, tables } = data;

    console.log("Updating table orders:", {
      detailsid,
      tableCount: tables?.length,
    });

    if (!detailsid || !tables || !Array.isArray(tables)) {
      return socket.emit("updatetableordersresult", { success: false });
    }

    // Build batch update query
    const promises = tables.map((table, index) => {
      return queryDatabase(
        "UPDATE chapterdetailstables SET tableOrder = ?, position = ? WHERE detailsid = ? AND tableid = ?",
        [index + 1, index, detailsid, table.id || table.tableid]
      );
    });

    Promise.all(promises)
      .then(() => {
        console.log("Table orders updated successfully");
        socket.emit("updatetableordersresult", { success: true });

        // Broadcast to other users
        socket.broadcast.emit("tableordersupdated", { detailsid });
      })
      .catch((error) => {
        console.error("Error updating table orders:", error);
        socket.emit("updatetableordersresult", { success: false });
      });
  });

  // ===== END NEW INDIVIDUAL FIGURES/TABLES HANDLERS =====

  // Example event
  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.id}`);

    // Handle multi-user editing cleanup
    if (socket.userData) {
      const { userid, username, detailsid } = socket.userData;
      if (detailsid) {
        const sectionRoom = `Section-${detailsid}`;
        socket.to(sectionRoom).emit("userLeftSection", {
          userid,
          username,
          detailsid,
        });
      }
    }

    // Clean up room tracking
    projectRooms.forEach((sockets, room) => {
      if (sockets.has(socket.id)) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          projectRooms.delete(room);
        }
        io.to(room).emit("userLeft", {
          projectId: room,
          userId: socket.id,
          users: sockets.size,
        });
      }
    });
  });
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
